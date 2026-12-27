"""One reproducible statement per vehicle. No inferred home location."""

from dataclasses import asdict, dataclass
from datetime import datetime
from decimal import Decimal
from zoneinfo import ZoneInfo

from . import __version__
from .detection import Reading, replay
from .ledger import Entry, totals
from .pricing import Tariff, _number, _utc, quote


@dataclass(frozen=True)
class Evidence:
    start: datetime
    location: str = "unknown"
    metered_kwh: Decimal | None = None
    receipt_eur: Decimal | None = None


def statement(*, vehicle: str, as_of: datetime, zone: ZoneInfo, readings: list[Reading],
              capacity_kwh: Decimal, efficiency: Decimal, target_soc: Decimal,
              tariffs: tuple[Tariff, ...] = (), evidence: tuple[Evidence, ...] = (),
              distance_km: dict[str, Decimal] | None = None,
              max_input_kw: Decimal | None = None) -> dict:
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

    def evidence_for(session):
        info = facts.pop(session.start, Evidence(session.start))
        # Former replays could attach the same location to each resumed segment.
        # Never guess whether two meters or tickets refer to one or two payments.
        for resumed in session.resumed_at:
            old = facts.pop(resumed, None)
            if old is not None and (old.location != info.location
                                    or old.metered_kwh is not None or old.receipt_eur is not None):
                raise ValueError("Expected one location and one session-level meter or receipt")
        return info

    def price(start_soc, end_soc, start, end, info):
        return quote(start_soc=start_soc, end_soc=end_soc, capacity_kwh=capacity_kwh,
                     efficiency=efficiency, location=info.location, start=start, end=end,
                     tariffs=tariffs, metered_kwh=info.metered_kwh, receipt_eur=info.receipt_eur)

    entries, history = [], []
    for session in timeline.closed:
        info = evidence_for(session)
        cost = price(session.start_soc, session.end_soc, session.start, session.last, info)
        entry = Entry(vehicle, session.start, session.last, info.location, session.partial, cost)
        entries.append(entry)
        history.append(dict(asdict(session), location=info.location, quote=asdict(cost)))

    live = None
    if timeline.current is not None:
        session = timeline.current
        info = evidence_for(session)
        if info.receipt_eur is not None:
            raise ValueError("A receipt requires a closed session")
        if timeline.state in ("charging", "probable") and timeline.latest.soc is not None:
            cost = price(session.start_soc, session.end_soc, session.start, session.last, info)
            # Projection at today's price, without reusing past meter readings.
            forecast = asdict(price(session.end_soc, max(target_soc, session.end_soc),
                                    as_of, as_of, Evidence(session.start, info.location)))
            duration = timeline.latest.usable_minutes() if timeline.latest.remaining_at else None
            live = dict(asdict(session), location=info.location, quote=asdict(cost),
                        to_target=forecast, remaining_min=duration)
    if facts:
        raise ValueError("Evidence has no matching session")

    return {
        "version": __version__, "vehicle": vehicle, "as_of": as_of, "zone": zone.key,
        "capacity_kwh": capacity_kwh, "efficiency": efficiency, "target_soc": target_soc,
        "max_input_kw": max_input_kw,
        "state": timeline.state,
        "anomalies": [asdict(item) for item in timeline.anomalies],
        "last_source": timeline.latest.source if timeline.latest else None,
        "last_plug": timeline.latest.plug if timeline.latest else None,
        "last_charge": timeline.latest.charge if timeline.latest else None,
        "last_soc": timeline.latest.soc if timeline.latest else None,
        "live": live, "history": history,
        "totals": {period: totals(entries, vehicle=vehicle, at=as_of, zone=zone, period=period,
                                  distance_km=(distance_km or {}).get(period))
                   for period in ("week", "month", "year")},
    }
