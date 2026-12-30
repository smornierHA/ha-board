"""Offline advisory supervision. All timestamps, inputs and memory come from the caller."""

from dataclasses import dataclass, replace
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Iterable

from .detection import DEFAULT_POINTS_PER_HOUR, MAX_AGE, MAX_CLOCK_LEAD, Reading, _cycles, explicit, replay
from .notifications import Outbox, Preview
from .pricing import _number, _utc

MIN = timedelta(minutes=1)
ZERO = timedelta()
CHARGING = ("charging", "probable")
MODES = ("daily", "long_distance", "vacation", "manual")


@dataclass(frozen=True)
class Settings:
    recommended: int = 30
    low: int = 15
    critical: int = 10
    prealert: int = 77
    daily: int = 80
    long_distance: int = 100
    vacation: int = 50
    vacation_low: int = 45
    winter: bool = True
    cooldown_min: int = 60
    offline_min: int = 30
    departure_lead_min: int = 60
    unplugged_min: int = 15
    notifications_enabled: bool = True
    muted: frozenset[str] = frozenset()
    max_points_per_hour: Decimal | None = None
    manual: int = 80

    def __post_init__(self):
        values = (self.critical, self.low, self.recommended, self.vacation_low,
                  self.vacation, self.prealert, self.daily, self.long_distance)
        if not (all(type(v) is int for v in values)
                and 0 < self.critical < self.low < self.recommended < self.prealert
                < self.daily <= self.long_distance <= 100
                and self.recommended < self.vacation_low < self.vacation < self.daily
                and type(self.manual) is int and 1 <= self.manual <= 100):
            raise ValueError("Invalid alert thresholds or targets")
        for value in (self.cooldown_min, self.departure_lead_min, self.unplugged_min,
                      self.offline_min):
            if type(value) is not int or not 1 <= value <= 1440:
                raise ValueError("Expected a time between one minute and one day")
        if type(self.winter) is not bool or self.offline_min * MIN < MAX_AGE:
            raise ValueError("Invalid winter or offline settings")
        if not isinstance(self.muted, frozenset) or type(self.notifications_enabled) is not bool:
            raise ValueError("Invalid notification settings")
        if self.max_points_per_hour is not None:
            if not _number(self.max_points_per_hour, "max_points_per_hour"):
                raise ValueError("Expected a positive physical limit")

    def target(self, mode: str) -> int:
        return {"daily": self.daily, "long_distance": self.long_distance,
                "vacation": self.vacation, "manual": self.manual}[mode]


@dataclass(frozen=True)
class Check:
    """A synthetic request to verify. Acceptance alone never confirms execution."""
    operation: str
    issued: datetime
    rejected: bool = False

    def __post_init__(self):
        if self.operation not in ("start", "stop") or type(self.rejected) is not bool:
            raise ValueError("Invalid check")
        object.__setattr__(self, "issued", _utc(self.issued))


@dataclass(frozen=True)
class Context:
    mode: str = "daily"
    selected_at: datetime | None = None
    departure: datetime | None = None
    location: str = "unknown"
    location_at: datetime | None = None
    home_since: datetime | None = None
    celsius: Decimal | None = None
    temperature_at: datetime | None = None
    parked_at: datetime | None = None
    last_contact: datetime | None = None
    manual_intervention: bool = False
    trip_action_supported: bool = False
    check: Check | None = None

    def __post_init__(self):
        if self.mode not in MODES or self.location not in ("unknown", "home", "public"):
            raise ValueError("Invalid mode or location")
        if any(type(x) is not bool for x in (self.manual_intervention, self.trip_action_supported)):
            raise ValueError("Expected flags")
        for field in ("selected_at", "departure", "location_at", "home_since",
                      "temperature_at", "parked_at", "last_contact"):
            value = getattr(self, field)
            if value is not None:
                object.__setattr__(self, field, _utc(value))
        if self.celsius is not None:
            if type(self.celsius) not in (int, Decimal) or not Decimal(self.celsius).is_finite():
                raise ValueError("Invalid outside temperature")


@dataclass(frozen=True)
class Decision:
    mode: str
    target: int
    state: str
    soc: Decimal | None
    estimated_at: datetime | None
    anomalies: tuple[str, ...]
    verification: str | None
    preview: Preview | None
    memory: dict


def _recent(stamp, now, lifetime=MAX_AGE):
    return stamp is not None and ZERO <= now - stamp < lifetime


def _home(context, now):
    return context.location == "home" and _recent(context.location_at, now)


def _forecast(rows, current, target, now, limit):
    """Extrapolate a short, uninterrupted span, never Renault's full-charge timer."""
    samples = []
    for row in reversed(rows):
        if (row.source < current.start or row.soc is None
                or explicit(row) not in ("charging", "unknown")):
            break
        if samples:
            gap = samples[-1].source - row.source
            if gap > 7 * MIN or row.soc > samples[-1].soc:
                break
        samples.append(row)
        if len(samples) == 6:
            break
    if len(samples) < 3 or samples[0].soc == samples[2].soc:
        return None
    newest, oldest = samples[0], samples[-1]
    span = newest.source - oldest.source
    gain = newest.soc - oldest.soc
    if span < 8 * MIN or newest.soc >= target or gain <= 0:
        return None
    rate = Decimal(gain) * 3600 / Decimal(str(span.total_seconds()))
    if rate > (limit or DEFAULT_POINTS_PER_HOUR):
        return None
    seconds = (target - newest.soc) * 3600 / rate
    if seconds > 86400:
        return None
    eta = newest.source + timedelta(seconds=round(seconds))
    return eta if eta > now else None


def _verify(check, rows, timeline, now, out):
    if not check or check.issued > now:
        return None
    if not check.rejected:
        wanted = ("charging",) if check.operation == "start" else ("idle", "unplugged")
        rejected = {a.source for a in timeline.anomalies}
        # A transient confirmation may be followed by the opposite state in one batch.
        if any(check.issued < min(row.source, row.received)
               and max(row.source, row.received) <= check.issued + MAX_AGE
               and row.soc is not None and row.source not in rejected
               and explicit(row) in wanted for row in rows):
            return "observed"
        if now - check.issued < MAX_AGE:
            return "pending"
    label = "Démarrage" if check.operation == "start" else "Arrêt"
    out.add(check.operation + "_failed", f"{label} refusé ou non confirmé.",
            key=check.issued.isoformat())
    return "failed"


def _mode(context, previous, timeline, rows, now):
    if context.mode != "long_distance":
        return context.mode, None, previous.get("trip_session") if context.mode == "daily" else None
    if context.selected_at is None or context.selected_at > now:
        raise ValueError("A long-distance plan requires a past or current selection time")
    token = context.selected_at.isoformat()
    if previous.get("spent") == token:
        return "daily", token, previous.get("trip_session")
    # Finishing while still plugged and physically leaving are distinct.
    used = [s for s in timeline.closed if s.reason in ("idle", "unplugged")
            and s.last >= context.selected_at
            and (context.departure is None or s.last <= context.departure)]
    if used:
        rejected = {a.source for a in timeline.anomalies}
        unplug = next((row.source for row in rows if row.source >= used[0].last
                       and row.source not in rejected and explicit(row) == "unplugged"), None)
        if unplug is not None:
            # Retain this session's goal even on replay after returning to daily mode.
            last = next(s for s in reversed(used) if s.last <= unplug)
            return "daily", token, last.start.isoformat()
    if context.departure is not None and context.departure <= now:
        return "daily", token, None
    return "long_distance", None, None


def _rearm(soc, settings, level):
    # Do not send weaker alerts as the battery recovers through the same bands.
    if soc > settings.recommended + 1:
        return 0
    if soc > settings.low + 1:
        return min(level, 1)
    if soc > settings.critical + 1:
        return min(level, 2)
    return level


def _battery_alerts(soc, settings, context, mode, now, out, level):
    level = _rearm(soc, settings, level)
    # Severity is already the latch for battery bands. Use a crossing identity
    # so a recovery and relapse in the same batch bypass the current condition.
    crossing = now.isoformat()
    # A deferred crossing must remain eligible on the next fresh observation.
    if soc <= settings.critical and level < 3:
        if out.add("critical", f"Batterie critique à {soc} %.", key=crossing):
            level = 3
    elif soc <= settings.low and level < 2:
        if out.add("low", f"Batterie faible à {soc} %.", key=crossing):
            level = 2
    elif soc <= settings.recommended and level < 1:
        if out.add("recommended", f"Batterie à {soc} %. Prévoir une recharge.", key=crossing):
            level = 1
    if mode == "vacation" and soc <= settings.vacation_low:
        out.add("vacation_low", f"Absence prolongée. Niveau sous surveillance à {soc} %.")
    if (settings.winter and soc < settings.recommended and context.celsius is not None
            and context.celsius < 0 and _recent(context.temperature_at, now, 30 * MIN)):
        text = f"Risque de froid à {context.celsius} °C avec {soc} % de batterie."
        if _recent(context.parked_at, now, 30 * MIN):
            text += " Trajet récent, penser au branchement après roulage."
        out.add("cold", text)
    return level


def _goal(out, token, soc, target, settings, active):
    """Use one goal identity for the synthetic replay and the persisted collector."""
    key = f"{token}-{target}"
    # A jump across both thresholds warrants only the useful target alert.
    # Never send a belated approach if a later reading drops below that goal.
    if out.seen("target", key):
        return True
    if soc >= target:
        out.add("target", f"Objectif de {target} % atteint. Niveau reçu {soc} %.", key=key)
    elif active and soc >= max(1, target - (settings.daily - settings.prealert)):
        out.add("prealert", f"Batterie à {soc} %. Objectif de {target} % proche.", key=key)
    else:
        return False
    return True


def _charge_alerts(timeline, target, settings, context, out, trip_session):
    latest = timeline.latest
    active = timeline.state in CHARGING
    session = timeline.current if active or timeline.state == "waiting" else None
    if timeline.state in ("idle", "unplugged") and timeline.closed:
        ended = timeline.closed[-1]
        if ended.reason in ("idle", "unplugged") and _recent(ended.last, out.now):
            session = ended
    if session is None or session.end_soc is None:
        return
    token = session.start.isoformat()
    out.join_session(token, {t.isoformat() for t in session.resumed_at})
    if token == trip_session:
        target = settings.long_distance
    # A later unplug or parked value is not part of the closed charge.
    soc = session.end_soc
    if _goal(out, token, soc, target, settings, active):
        return
    if active:
        if not session.partial:
            out.add("started", f"Recharge détectée à {soc} %.", key=token)
        elif timeline.state == "probable":
            out.add("probable", f"Recharge probable à {soc} %.", key=token)
    elif (timeline.state == "idle" and session.last == latest.source
          and latest.charge == "not_in_charge"
          and latest.plug == "plugged" and not context.manual_intervention
          and not (context.check and context.check.operation == "stop"
                   and session.start <= context.check.issued <= latest.source)):
        out.add("interrupted", f"Recharge interrompue à {soc} %, câble encore branché.", key=token)


def supervise(readings: Iterable[Reading], *, at: datetime, vehicle: str,
              settings: Settings = Settings(), context: Context = Context(),
              memory: dict | None = None) -> Decision:
    """Replay the vehicle window and evaluate one tick. Persist returned memory per vehicle."""
    now = _utc(at)
    previous = memory or {}
    if not isinstance(vehicle, str) or not vehicle.strip() or previous.get("vehicle", vehicle) != vehicle:
        raise ValueError("Expected one vehicle per memory")
    if previous and now < _utc(datetime.fromisoformat(previous["at"])):
        raise ValueError("Clock rollback")
    out = Outbox(vehicle, now, previous, settings.cooldown_min * MIN, settings.muted)
    available = [r for r in readings if r.received <= now]
    rows = list(_cycles(available, now))
    timeline = replay(available, at=now, max_points_per_hour=settings.max_points_per_hour)
    latest = timeline.latest
    state = timeline.state
    mode, spent, trip_session = _mode(context, previous, timeline, rows, now)
    target = settings.target(mode)
    level = previous.get("severity", 0)
    eta = None
    anomalies = []

    recent = max(available, key=lambda x: x.received, default=None)
    if recent and recent.source - (recent.source_received or recent.received) > MAX_CLOCK_LEAD:
        anomalies.append("future")
    elif recent and recent.received - recent.source >= MAX_AGE:
        anomalies.append("late")
    if state == "conflict":
        anomalies.append(timeline.anomalies[-1].reason if timeline.anomalies else "conflict")
    if state == "stale":
        anomalies.append("stale")
    if latest and latest.soc is None and state not in ("stale", "conflict"):
        anomalies.append("missing_soc")
    if context.last_contact and context.last_contact > now:
        raise ValueError("Contact in the future")
    # A resting car can stop publishing battery data. An old reading is always
    # marked stale, but this alone cannot prove a communication fault when parked.
    parked = latest is not None and explicit(latest) == "unplugged"
    if anomalies and not (parked and anomalies == ["stale"]):
        out.add("anomaly", "Données Renault à vérifier. Les estimations sont suspendues.")
    soc = latest.soc if latest and not anomalies else None
    since = latest.source if latest else datetime.fromisoformat(previous.get("since", now.isoformat()))
    if context.last_contact:
        if now - context.last_contact >= settings.offline_min * MIN and (
            not latest or latest.source <= context.last_contact
        ):
            out.add("offline", "Aucun contact récent avec les services Renault.")
    elif not parked and now - since >= settings.offline_min * MIN:
        out.add("offline", "Aucune mesure Renault fiable depuis une période prolongée.")

    if soc is not None and not anomalies:
        if level and previous:
            # A single batch can cover both a recovery and a later relapse.
            after = datetime.fromisoformat(previous["since"])
            rejected = {a.source for a in timeline.anomalies}
            for row in rows:
                if (after < row.source < latest.source and row.soc is not None
                        and row.source not in rejected):
                    level = _rearm(row.soc, settings, level)
        level = _battery_alerts(soc, settings, context, mode, now, out, level)
        if state in CHARGING and timeline.current:
            eta = _forecast(rows, timeline.current, target, now, settings.max_points_per_hour)
        _charge_alerts(timeline, target, settings, context, out, trip_session)
        grace = settings.unplugged_min * MIN
        if (state == "unplugged" and soc <= settings.recommended and _home(context, now)
                and context.home_since is not None and now - context.home_since >= grace
                and not context.manual_intervention
                and not any(explicit(r) != "unplugged" and now - r.source < grace
                            for r in rows)):
            out.add("home_unplugged", "Véhicule à domicile, batterie basse et câble débranché.")
        departure = context.departure
        if (departure and ZERO < departure - now <= settings.departure_lead_min * MIN
                and soc < target and (eta is None or eta > departure)):
            out.add("departure", f"Objectif de {target} % incertain avant le départ.",
                    key=departure.isoformat())
    elif (context.departure and ZERO < context.departure - now <= settings.departure_lead_min * MIN):
        out.add("departure", "Niveau de batterie à vérifier avant le départ.",
                key=context.departure.isoformat())

    check = context.check
    check_key = f"{check.operation}-{check.issued.isoformat()}" if check else None
    if (check and previous.get("check_key") == check_key
            and previous.get("verification") in ("observed", "failed")):
        verification = previous["verification"]
    else:
        verification = _verify(check, rows, timeline, now, out)
    preview = out.preview(allow_trip=(
        context.trip_action_supported and _home(context, now) and mode == "daily"
        and state == "charging" and not anomalies and not context.manual_intervention
        and settings.long_distance == 100 and target < 100 and soc is not None and soc < 100
    ))
    if not settings.notifications_enabled:
        preview = None
    saved = {"vehicle": vehicle, "at": now.isoformat(), "since": since.isoformat(),
             "scoped": out.scoped, "active": out.conditions, "last": out.last, "spent": spent,
             "trip_session": trip_session, "severity": level,
             "check_key": check_key, "verification": verification}
    return Decision(mode, target, state, soc, eta, tuple(anomalies), verification, preview, saved)


def simulate_trip_action(decision: Decision, action: str, *, at: datetime,
                         vehicle: str, context: Context) -> Context:
    """Return a new local plan only. No command handler or vehicle action."""
    now = _utc(at)
    preview = decision.preview
    if not (preview and action and preview.action == action and preview.vehicle == vehicle
            and _recent(preview.created, now, 5 * MIN) and _home(context, now)
            and context.trip_action_supported and context.mode == "daily"
            and not context.manual_intervention):
        raise ValueError("Unavailable or expired simulated action")
    return replace(context, mode="long_distance", selected_at=preview.created)
