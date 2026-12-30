"""One reproducible statement per vehicle. Only explicit or time-bound home evidence."""

from dataclasses import asdict, dataclass
from datetime import datetime
from decimal import Decimal
from zoneinfo import ZoneInfo

from . import __version__
from .detection import MAX_AGE, MAX_CLOCK_LEAD, Reading, explicit, replay
from .ledger import Entry, totals
from .pricing import Tariff, _number, _utc, quote


@dataclass(frozen=True)
class Evidence:
    start: datetime
    location: str = "unknown"
    metered_kwh: Decimal | None = None
    receipt_eur: Decimal | None = None
    location_source: str = "manual"


@dataclass(frozen=True)
class Origin:
    first: datetime
    declared: datetime
    level: Decimal
    home_at: datetime | None = None


def _context(session, origins, readings, limit):
    """Match a declaration to its exact first frame and corroborating prior level."""
    row = asdict(session)
    row.update(first_observed=session.start, start_estimated=False, declared_start=None)
    origin = origins.get(session.start)
    if origin is None or session.start_soc is None:
        return row, None
    earlier = [r for r in readings if r.source < session.start]
    prior = max(earlier, key=lambda r: r.source, default=None)
    delta = session.start - origin.declared
    if (prior is None or prior.soc is None or prior.soc != origin.level
            or prior.plug != "unplugged" or prior.charge != "not_in_charge"
            or not prior.source <= origin.declared <= session.start
            or session.start - prior.source >= MAX_AGE
            or not -MAX_CLOCK_LEAD <= prior.received - prior.source < MAX_AGE
            or not 0 <= origin.level <= session.start_soc
            or (session.start_soc - origin.level - 1) * 3600 > (limit or 120) * Decimal(str(delta.total_seconds()))):
        return row, None
    row.update(start_soc=origin.level, observed_soc=session.start_soc,
               declared_start=origin.declared, start_estimated=True)
    return row, origin.home_at


def statement(*, vehicle: str, as_of: datetime, zone: ZoneInfo, readings: list[Reading],
              capacity_kwh: Decimal, efficiency: Decimal, target_soc: Decimal,
              tariffs: tuple[Tariff, ...] = (), evidence: tuple[Evidence, ...] = (),
              distance_km: dict[str, Decimal] | None = None,
              max_input_kw: Decimal | None = None, origins=()) -> dict:
    """Price a replay. External evidence is matched by exact session start."""
    if not isinstance(vehicle, str) or not vehicle.strip():
        raise ValueError("A vehicle key is required")
    if _number(target_soc, "target_soc") > 100:
        raise ValueError("Invalid target")
    if not _number(capacity_kwh, "capacity_kwh") or not 0 < _number(efficiency, "efficiency") <= 1:
        raise ValueError("Invalid capacity or efficiency")
    if not isinstance(zone, ZoneInfo):
        raise ValueError("Invalid zone")
    if distance_km is not None and (not isinstance(distance_km, dict)
                                    or set(distance_km) - {"week", "month", "year"}):
        raise ValueError("Expected distances by period")
    limit = (None if max_input_kw is None else
             _number(max_input_kw, "max_input_kw") * 100 / capacity_kwh)
    timeline = replay(readings, at=as_of, max_points_per_hour=limit)
    facts = {}
    for item in evidence:
        start = _utc(item.start)
        if start in facts:
            raise ValueError("Duplicate evidence")
        facts[start] = item

    declarations = {o.first: o for o in origins}

    def evidence_for(session):
        info = facts.pop(session.start, Evidence(session.start))
        # Former replays could attach the same location to each resumed segment.
        # Never guess whether two meters or tickets refer to one or two payments.
        for resumed in session.resumed_at:
            old = facts.pop(resumed, None)
            if old is not None and (old.location != info.location
                                    or old.metered_kwh is not None or old.receipt_eur is not None):
                raise ValueError("Expected one location and one session-level meter or receipt")
        row, gps = _context(session, declarations, readings, limit)
        if (info.location == "unknown" and gps is not None
                and abs(gps - session.start) <= MAX_AGE / 2 and abs(gps - row["declared_start"]) <= MAX_AGE / 2):
            info = Evidence(session.start, "home", info.metered_kwh, info.receipt_eur, "zone")
        row.update(location=info.location, location_source=(
            info.location_source if info.location != "unknown" else "unknown"))
        return row, info

    def price(start_soc, end_soc, start, end, info):
        return quote(start_soc=start_soc, end_soc=end_soc, capacity_kwh=capacity_kwh,
                     efficiency=efficiency, location=info.location, start=start, end=end,
                     tariffs=tariffs, metered_kwh=info.metered_kwh, receipt_eur=info.receipt_eur)

    entries, history = [], []
    for session in timeline.closed:
        row, info = evidence_for(session)
        cost = price(row["start_soc"], session.end_soc, row["declared_start"] or session.start, session.last, info)
        entry = Entry(vehicle, row["declared_start"] or session.start, session.last, info.location, session.partial, cost)
        entries.append(entry)
        history.append(dict(row, quote=asdict(cost)))

    live = last_live = None
    if timeline.current is not None:
        session = timeline.current
        row, info = evidence_for(session)
        if info.receipt_eur is not None:
            raise ValueError("A receipt requires a closed session")
        delayed = (timeline.state == "stale" and timeline.latest.plug == "plugged"
                   and timeline.latest.charge == "charge_in_progress"
                   and timeline.latest.source == session.last)
        paused = explicit(timeline.latest) == "waiting" and timeline.latest.source == session.last
        if (timeline.state in ("charging", "probable") or delayed or paused) and timeline.latest.soc is not None:
            cost = price(row["start_soc"], session.end_soc, row["declared_start"] or session.start, session.last, info)
            # Projection at today's price, without reusing past meter readings.
            forecast = asdict(price(session.end_soc, max(target_soc, session.end_soc),
                                    as_of, as_of, Evidence(session.start, info.location)))
            duration = timeline.latest.usable_minutes() if timeline.latest.remaining_at else None
            live = dict(row, quote=asdict(cost), to_target=forecast,
                        remaining_min=None if delayed or paused else duration, provisional=True)
            if paused:
                last_live, live = live, None
    if facts:
        raise ValueError("Evidence has no matching session")

    latest = timeline.latest
    tracking = ("uncertain" if latest is None or timeline.state in ("conflict", "unknown")
                else "delayed" if timeline.state == "stale" and live
                else "parked" if timeline.state == "stale" and latest.plug == "unplugged"
                and latest.soc is not None and not timeline.current and latest.charge != "charge_in_progress"
                else "uncertain" if timeline.state == "stale"
                else "charging" if timeline.state == "charging" else "fresh")
    retry_source = min((r.source for r in readings
                        if as_of < r.source <= (r.source_received or r.received) + MAX_CLOCK_LEAD
                        and r.received <= as_of), default=None)
    return {
        "tracking": tracking, "retry_source": retry_source,
        "last_received": (latest.source_received or latest.received) if latest else None,
        "version": __version__, "vehicle": vehicle, "as_of": as_of, "zone": zone.key,
        "capacity_kwh": capacity_kwh, "efficiency": efficiency, "target_soc": target_soc,
        "max_input_kw": max_input_kw,
        "state": timeline.state,
        "anomalies": [asdict(item) for item in timeline.anomalies],
        "last_source": timeline.latest.source if timeline.latest else None,
        "last_plug": timeline.latest.plug if timeline.latest else None,
        "last_charge": timeline.latest.charge if timeline.latest else None,
        "last_soc": timeline.latest.soc if timeline.latest else None,
        "live": live, "last_live": last_live, "history": history,
        "totals": {period: totals(entries, vehicle=vehicle, at=as_of, zone=zone, period=period,
                                  distance_km=(distance_km or {}).get(period))
                   for period in ("week", "month", "year")},
    }
