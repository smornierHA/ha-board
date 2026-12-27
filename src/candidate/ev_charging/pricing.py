"""Pure, single-session EV pricing. Only euro() rounds to cents."""

from dataclasses import dataclass
from datetime import UTC, datetime
from decimal import ROUND_HALF_UP, Decimal


def _number(value: Decimal | int, field: str) -> Decimal:
    if isinstance(value, bool) or not isinstance(value, (Decimal, int)):
        raise ValueError(f"{field} must be a Decimal or integer")
    result = Decimal(value)
    if not result.is_finite() or result < 0:
        raise ValueError(f"{field} must be finite and non-negative")
    return result


def _utc(value: datetime) -> datetime:
    if not isinstance(value, datetime) or value.utcoffset() is None:
        raise ValueError("Expected a time with an explicit UTC offset")
    return value.astimezone(UTC)


def euro(amount: Decimal) -> Decimal:
    """Round once for display, after summing all unrounded charges."""
    return _number(amount, "amount").quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


@dataclass(frozen=True)
class Tariff:
    since: datetime
    eur_per_kwh: Decimal

    def __post_init__(self):
        _utc(self.since)
        object.__setattr__(self, "eur_per_kwh", _number(self.eur_per_kwh, "eur_per_kwh"))


@dataclass(frozen=True)
class Quote:
    """stored_kwh is always a SoC estimate. energy_source describes grid_kwh."""

    grid_kwh: Decimal | None
    stored_kwh: Decimal | None
    euros: Decimal | None
    energy_source: str
    cost_source: str
    tariff: Tariff | None


def _single_tariff(tariffs: tuple[Tariff, ...], start: datetime, end: datetime) -> Tariff | None:
    """Do not split energy by time when a price changes inside the interval."""
    rates = {}
    for item in tariffs:
        if not isinstance(item, Tariff):
            raise ValueError("Expected a Tariff")
        instant = _utc(item.since)
        if instant in rates and rates[instant].eur_per_kwh != item.eur_per_kwh:
            raise ValueError("Conflicting tariffs at the same instant")
        rates[instant] = item
    effective = max((t for t in rates if t <= start), default=None)
    if effective is None:
        return None
    active = rates[effective]
    if any(
        start < t < end and item.eur_per_kwh != active.eur_per_kwh
        for t, item in rates.items()
    ):
        return None
    return active


def quote(
    *,
    start_soc: Decimal | None,
    end_soc: Decimal | None,
    capacity_kwh: Decimal,
    efficiency: Decimal,
    location: str,
    start: datetime,
    end: datetime,
    tariffs: tuple[Tariff, ...] = (),
    metered_kwh: Decimal | None = None,
    receipt_eur: Decimal | None = None,
) -> Quote:
    """Price [start, end) using percentages for SoC and a fraction for efficiency."""
    start, end = _utc(start), _utc(end)
    if end < start:
        raise ValueError("Session ends before it starts")
    if location not in ("home", "public", "unknown"):
        raise ValueError("Invalid location")
    capacity_kwh = _number(capacity_kwh, "capacity_kwh")
    efficiency = _number(efficiency, "efficiency")
    if not capacity_kwh or not 0 < efficiency <= 1:
        raise ValueError("Expected positive capacity and efficiency in (0, 1]")
    for soc in (start_soc, end_soc):
        if soc is not None and _number(soc, "soc") > 100:
            raise ValueError("SoC exceeds 100%")

    stored = grid = None
    source = "unknown"
    if start_soc is not None and end_soc is not None:
        if end_soc < start_soc:
            raise ValueError("SoC decreased during the session")
        stored = capacity_kwh * (end_soc - start_soc) / 100
    if metered_kwh is not None:
        grid, source = _number(metered_kwh, "metered_kwh"), "meter"
    elif stored is not None:
        grid, source = stored / efficiency, "estimated"

    if receipt_eur is not None:
        return Quote(grid, stored, _number(receipt_eur, "receipt_eur"), source, "receipt", None)
    if location == "home" and grid is not None:
        tariff = _single_tariff(tariffs, start, end)
        if tariff is not None:
            # Divide last: a repeating grid value can shift a half-cent downward.
            if metered_kwh is None:
                cost = stored * tariff.eur_per_kwh / efficiency
            else:
                cost = grid * tariff.eur_per_kwh
            return Quote(grid, stored, cost, source, source, tariff)
    return Quote(grid, stored, None, source, "unknown", None)
