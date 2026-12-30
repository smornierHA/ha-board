"""Calendar totals for a vehicle, calculated from immutable session quotes."""

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import datetime, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

from .pricing import Quote, _number, _utc

LOCATIONS = ("home", "public", "unknown")


@dataclass(frozen=True)
class Entry:
    vehicle: str
    start: datetime
    end: datetime
    location: str
    partial: bool
    quote: Quote

    def __post_init__(self):
        # Compare absolute instants even during a repeated hour in autumn.
        object.__setattr__(self, "start", _utc(self.start))
        object.__setattr__(self, "end", _utc(self.end))
        if self.end < self.start or not self.vehicle or self.location not in LOCATIONS:
            raise ValueError("Invalid vehicle, location or session interval")
        if not isinstance(self.partial, bool) or not isinstance(self.quote, Quote):
            raise ValueError("Expected a boolean partial flag and a Quote")
        if self.location != "home" and self.quote.tariff is not None:
            raise ValueError("A home tariff cannot apply outside home")


def validate_intervals(entries: Iterable[Entry]) -> list[Entry]:
    """Accept identical retries. Never guess which of two overlapping imports is correct."""
    result = []
    for entry in sorted(entries, key=lambda e: (e.vehicle, e.start)):
        if result and result[-1].vehicle == entry.vehicle:
            previous = result[-1]
            if previous == entry:
                continue
            if previous.start == entry.start or entry.start < previous.end:
                raise ValueError("Overlapping sessions for one vehicle")
        result.append(entry)
    return result


def _summary(entries: list[Entry]) -> dict:
    """Keep known subtotals visible even when the total is unavailable."""
    complete = [entry.quote for entry in entries if not entry.partial]
    result = {"complete_count": len(complete), "partial_count": len(entries) - len(complete)}
    for metric, source, missing in (
        ("euros", "cost_source", "missing_euros_count"),
        ("grid_kwh", "energy_source", "missing_kwh_count"),
    ):
        amounts = {}
        result[missing] = 0
        for item in complete:
            value = getattr(item, metric)
            if value is None:
                result[missing] += 1
                continue
            key = getattr(item, source)
            amounts[key] = amounts.get(key, Decimal(0)) + _number(value, metric)
        result[metric + "_by_source"] = amounts
        result[metric] = sum(amounts.values()) if complete and not result[missing] else None
    return result


def totals(
    entries: Iterable[Entry],
    *,
    vehicle: str,
    at: datetime,
    zone: ZoneInfo,
    period: str,
    distance_km: Decimal | None = None,
) -> dict:
    """Assign each session to its local end date. Distance must cover the same period."""
    at = _utc(at)
    if not isinstance(zone, ZoneInfo):
        raise ValueError("Expected an explicit time zone")
    today = at.astimezone(zone).date()
    first = {
        "week": today - timedelta(days=today.weekday()),
        "month": today.replace(day=1),
        "year": today.replace(month=1, day=1),
    }.get(period)
    if first is None:
        raise ValueError("Expected week, month or year")

    unique = validate_intervals(entry for entry in entries if entry.vehicle == vehicle)
    selected = [
        item for item in unique
        if item.end <= at and item.end.astimezone(zone).date() >= first
    ]
    result = _summary(selected)
    result["by_location"] = {
        place: _summary([item for item in selected if item.location == place])
        for place in LOCATIONS
    }
    result["eur_per_100km"] = None
    if distance_km is not None:
        distance = _number(distance_km, "distance_km")
        if distance and result["euros"] is not None and not result["partial_count"]:
            result["eur_per_100km"] = result["euros"] * 100 / distance
    return result
