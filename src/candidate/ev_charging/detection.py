"""Replay coherent battery snapshots for one vehicle, without issuing actions."""

from dataclasses import dataclass, replace
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Iterable

from .pricing import _number, _utc

MAX_AGE = timedelta(minutes=10)
MAX_CLOCK_LEAD = timedelta(seconds=5)
# Bound inference to a single connected interval. Beyond this, require review.
MAX_BRIDGE = timedelta(hours=4)
# Fallback for AC replays without a vehicle-specific input limit, in points/hour.
DEFAULT_POINTS_PER_HOUR = Decimal(120)
UNKNOWN = {"unknown", "unavailable", None}
PLUGS = {"plugged", "plugged_waiting_for_charge"}
WAITING = {"waiting_for_a_planned_charge", "waiting_for_current_charge"}


@dataclass(frozen=True)
class Reading:
    source: datetime
    received: datetime
    soc: Decimal | None
    plug: str | None = None
    charge: str | None = None
    remaining: Decimal | None = None  # minutes, never proof of current flow
    remaining_at: datetime | None = None

    source_received: datetime | None = None
    continuity_lost: bool = False
    disconnected: bool = False

    def __post_init__(self):
        object.__setattr__(self, "source", _utc(self.source))
        object.__setattr__(self, "received", _utc(self.received))
        if self.source_received is not None:
            object.__setattr__(self, "source_received", _utc(self.source_received))
        if self.remaining_at is not None:
            object.__setattr__(self, "remaining_at", _utc(self.remaining_at))
        if self.soc is not None and _number(self.soc, "soc") > 100:
            raise ValueError("Invalid battery percentage")
        if self.remaining is not None:
            _number(self.remaining, "remaining")
        if not all(v is None or isinstance(v, str) for v in (self.charge, self.plug)):
            raise ValueError("Expected detailed charge and plug states")

    def usable_minutes(self) -> Decimal | None:
        if self.remaining_at is not None and self.remaining_at != self.source:
            return None
        return self.remaining if self.remaining and self.remaining > 0 else None


@dataclass(frozen=True)
class Session:
    start: datetime
    last: datetime
    start_soc: Decimal | None
    end_soc: Decimal | None
    partial: bool
    reason: str = "open"
    resumed_at: tuple[datetime, ...] = ()
    # A bad frame interrupts a session at its previous trustworthy reading.
    # Keep its source separate from the last billable instant.
    interrupted_by: datetime | None = None
    # A first observation in progress is not a proven start. A separate
    # marker survives the terminal reason and any later gap or pause.
    start_unconfirmed: bool = False
    gaps: tuple[tuple[datetime, datetime], ...] = ()


@dataclass(frozen=True)
class Anomaly:
    source: datetime
    reason: str


@dataclass(frozen=True)
class Replay:
    state: str
    latest: Reading | None
    current: Session | None
    closed: tuple[Session, ...]
    anomalies: tuple[Anomaly, ...] = ()


def explicit(r: Reading) -> str:
    """A missing field is not an off signal. A charge end is not a cable event."""
    if r.plug == "unplugged":
        if r.charge in ("not_in_charge", "charge_ended") or r.charge in UNKNOWN:
            return "unplugged"
        return "conflict"
    if r.plug not in PLUGS and r.plug not in UNKNOWN:
        return "conflict"
    if r.charge == "charge_in_progress":
        return "conflict" if r.plug == "plugged_waiting_for_charge" else "charging"
    if r.charge in ("charge_ended", "not_in_charge"):
        return "idle"
    if r.charge in WAITING or (r.plug == "plugged_waiting_for_charge" and r.charge in UNKNOWN):
        return "waiting"
    return "unknown" if r.charge in UNKNOWN else "conflict"


def _rising(rows: list[Reading]) -> bool:
    if len(rows) != 3 or any(r.soc is None or r.usable_minutes() is None for r in rows):
        return False
    return rows[-1].soc > rows[0].soc and all(
        timedelta(minutes=4) <= b.source - a.source <= timedelta(minutes=7)
        and b.soc >= a.soc and b.remaining < a.remaining
        for a, b in zip(rows, rows[1:])
    )


def _cycles(readings: Iterable[Reading], now: datetime):
    """HA entities from one source packet can arrive seconds apart."""
    previous = None
    for r in sorted(readings, key=lambda x: (x.received, x.source)):
        receipt = r.source_received or r.received
        if (max(r.received, r.source) > now or r.source - receipt > MAX_CLOCK_LEAD
                or r.received - r.source >= MAX_AGE):
            continue
        if previous is not None:
            if r.source < previous.source:
                continue
            if r.source > previous.source:
                yield previous
            else:
                # Combine complementary updates, without refreshing the source date.
                r = replace(r,
                            plug=previous.plug if r.plug in UNKNOWN else r.plug,
                            charge=previous.charge if r.charge in UNKNOWN else r.charge,
                            soc=previous.soc if r.soc is None else r.soc,
                            remaining=previous.remaining if r.remaining is None else r.remaining,
                            remaining_at=(previous.remaining_at if r.remaining is None
                                          else r.remaining_at))
        previous = r
    if previous is not None:
        yield previous


def _over_limit(r: Reading, start: datetime, soc: Decimal, limit: Decimal) -> bool:
    # One point of tolerance for integer rounding, including across a whole session.
    seconds = Decimal(str((r.source - start).total_seconds()))
    return (r.soc - soc - 1) * 3600 > limit * seconds


def _soc_issue(r: Reading, baseline: Reading | None, limit: Decimal,
               current: Session | None, charging: bool, confirmed: bool) -> str | None:
    """Compare with the last credible level, including across missing SoC samples."""
    if r.soc is None:
        return None
    if current and current.start_soc is not None:
        if _over_limit(r, current.start, current.start_soc, limit):
            return "jump"
    if baseline:
        if _over_limit(r, baseline.source, baseline.soc, limit):
            return "jump"
        if r.source - baseline.source < MAX_AGE and (charging or baseline.soc == 100):
            return None
    if r.soc == 100 and not confirmed:
        return "unconfirmed_full"
    return None


def replay(readings: Iterable[Reading], *, at: datetime,
           max_points_per_hour: Decimal | None = None) -> Replay:
    """Rebuild deterministically. Keep interruptions distinct from telemetry gaps."""
    now = _utc(at)
    latest = current = baseline = pending_full = last_cycle = None
    state = "unknown"
    closed = []
    trend = []
    anomalies = []

    limit = (DEFAULT_POINTS_PER_HOUR if max_points_per_hour is None
             else _number(max_points_per_hour, "max_points_per_hour"))
    if not limit:
        raise ValueError("Non-positive power limit")

    for r in _cycles(readings, now):
        last_cycle = r.source
        status = explicit(r)
        gap = latest is not None and r.source - latest.source >= MAX_AGE
        confirmed = pending_full is not None and r.source - pending_full < MAX_AGE
        issue = _soc_issue(r, baseline, limit, current, state in ("charging", "probable"), confirmed)
        if current and r.soc is not None and current.end_soc is not None and r.soc < current.end_soc:
            issue = "decrease"
        if status == "conflict" and not issue:
            issue = "conflict"
        pending_full = r.source if issue == "unconfirmed_full" and status != "conflict" else None

        # A pause belongs to this session only while the observed level stays fixed.
        ambiguous_pause = (current and state == "waiting" and
                           (r.soc is None or r.soc != current.end_soc or status == "unknown"))
        # Silence alone is not evidence that a cable was removed. Link only
        # two coherent, explicit charging observations on the same connection.
        continuation = (status == "charging" and r.plug == "plugged" and not r.disconnected)
        # One explicit stop may itself be the first message after a silence.
        # Never extrapolate an end from an absent cable state or a full-battery spike.
        terminal = (status in ("idle", "unplugged") and r.plug in ("plugged", "unplugged")
                    and r.charge in ("charge_ended", "not_in_charge"))
        if (gap and not issue and current and state == "charging"
                and latest.plug == "plugged" and (continuation or terminal)
                and r.source - latest.source <= MAX_BRIDGE and r.soc is not None
                and current.end_soc is not None and r.soc >= current.end_soc
                and r.soc != 100):
            current = replace(current, gaps=(*current.gaps, (latest.source, r.source)),
                              resumed_at=(*current.resumed_at, r.source) if continuation else current.resumed_at,
                              partial=current.partial or r.continuity_lost)
            gap = False
        if gap or issue or ambiguous_pause or (r.disconnected and current and status == "charging"):
            trend.clear()
            if current:
                reason = "gap" if gap or r.disconnected else issue or "pause"
                closed.append(replace(current, partial=True, reason=reason,
                                      interrupted_by=None if gap else r.source))
                current = None
            state = "unknown"
        if issue:
            anomalies.append(Anomaly(r.source, issue))
            state = "conflict"
            continue

        if status == "unknown":
            trend = (trend + [r])[-3:]
            if _rising(trend):
                status = "probable"
        else:
            trend.clear()

        if current is None and status in ("charging", "probable"):
            first = trend[0] if status == "probable" else r
            partial = (status == "probable" or state not in ("idle", "unplugged", "waiting")
                       or first.soc is None)
            current = Session(first.source, r.source, first.soc, r.soc, partial,
                              start_unconfirmed=partial)
        elif current is not None:
            if status in ("unplugged", "idle"):
                closed.append(replace(current, last=r.source, end_soc=r.soc, reason=status,
                                      partial=current.partial or r.soc is None))
                current = None
            elif status in ("charging", "probable", "waiting") and r.soc is not None:
                if state == "waiting" and status == "charging":
                    current = replace(current, resumed_at=(*current.resumed_at, r.source))
                current = replace(current, last=r.source, end_soc=r.soc,
                                  partial=current.partial or status == "probable")
            else:
                current = replace(current, partial=True)
        if r.soc is not None:
            baseline = r
        latest, state = r, status

    if last_cycle is not None and now - last_cycle >= MAX_AGE:
        state = "stale"
    return Replay(state, latest, current, tuple(closed), tuple(anomalies))
