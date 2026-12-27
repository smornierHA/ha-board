"""Replay coherent battery snapshots for one vehicle, without issuing actions."""

from dataclasses import dataclass, replace
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Iterable

from .pricing import _number, _utc

MAX_AGE = timedelta(minutes=10)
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

    def __post_init__(self):
        object.__setattr__(self, "source", _utc(self.source))
        object.__setattr__(self, "received", _utc(self.received))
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


@dataclass(frozen=True)
class Replay:
    state: str
    latest: Reading | None
    current: Session | None
    closed: tuple[Session, ...]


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
        if r.received > now or not timedelta() <= r.received - r.source < MAX_AGE:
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


def replay(readings: Iterable[Reading], *, at: datetime,
           max_points_per_hour: Decimal | None = None) -> Replay:
    """Rebuild from the same observation window on restart. Never bill a gap."""
    now = _utc(at)
    latest = current = None
    state = "unknown"
    closed = []
    trend = []

    if max_points_per_hour is not None:
        max_points_per_hour = _number(max_points_per_hour, "max_points_per_hour")
        if not max_points_per_hour:
            raise ValueError("Non-positive power limit")

    for r in _cycles(readings, now):
        status = explicit(r)
        gap = latest is not None and r.source - latest.source >= MAX_AGE
        discontinuity = None
        if latest and latest.soc is not None and r.soc is not None and max_points_per_hour:
            # One point of tolerance for integer SoC reporting.
            seconds = Decimal(str((r.source - latest.source).total_seconds()))
            if r.soc - latest.soc > 1 + max_points_per_hour * seconds / 3600:
                discontinuity = "jump"
        if current and r.soc is not None and current.end_soc is not None and r.soc < current.end_soc:
            discontinuity = "decrease"
        if gap or discontinuity or status == "conflict":
            trend.clear()
            if current:
                reason = "gap" if gap else discontinuity or "conflict"
                closed.append(replace(current, partial=True, reason=reason))
                current = None
            state = "unknown"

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
            current = Session(first.source, r.source, first.soc, r.soc, partial)
        elif current is not None:
            if status in ("unplugged", "idle", "waiting"):
                closed.append(replace(current, last=r.source, end_soc=r.soc, reason=status,
                                      partial=current.partial or r.soc is None or status == "waiting"))
                current = None
            elif status in ("charging", "probable") and r.soc is not None:
                current = replace(current, last=r.source, end_soc=r.soc,
                                  partial=current.partial or status == "probable")
            else:
                current = replace(current, partial=True)
        latest, state = r, status

    if latest and now - latest.source >= MAX_AGE:
        state = "stale"
    return Replay(state, latest, current, tuple(closed))
