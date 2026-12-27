"""Read-only projection of Renault entity states. No API credentials, polling or actions."""

from datetime import datetime, timedelta
from decimal import Decimal
import re

from .detection import Reading, UNKNOWN
from .pricing import _number, _utc


FIELDS = {"source", "soc", "plug", "charge", "remaining", "remaining_at"}
# The detailed cable/charge entities can arrive seconds apart in a single HA cycle.
SETTLE = timedelta(seconds=8)


def _mapping(mapping):
    if not {"source", "soc"} <= mapping.keys() <= FIELDS:
        raise ValueError("Missing or unsupported field mapping")
    if len(set(mapping.values())) != len(mapping) or not all(
        re.fullmatch(r"sensor\.[a-z0-9_]+", item) for item in mapping.values()
    ):
        raise ValueError("Use distinct detailed sensor entities")
    return {entity: field for field, entity in mapping.items()}


def snapshot(hass, mapping):
    """Read the local HA state machine only, without retaining attributes."""
    rows = []
    for entity in _mapping(mapping):
        state = hass.states.get(entity)
        if state is None:
            raise ValueError("Mapped entity absent from HA")
        rows.append(dict(entity_id=entity, state=state.state, last_updated=state.last_updated))
    return rows


def instant(value):
    return _utc(datetime.fromisoformat(value) if isinstance(value, str) else value)


def _value(field, value):
    if value in UNKNOWN:
        return None
    if field in ("source", "remaining_at"):
        return instant(value).isoformat()
    if not isinstance(value, str):
        raise ValueError("Expected HA state text")
    if field in ("soc", "remaining"):
        number = _number(Decimal(value), field)
        if field == "soc" and number > 100:
            raise ValueError("Invalid percentage")
        return str(number)
    if not re.fullmatch("[a-z0-9_]{1,48}", value):
        raise ValueError("Invalid HA state")
    return value


def events(mapping, states):
    """Flatten HA state lists or full Recorder histories before private persistence."""
    names = _mapping(mapping)
    for group in states:
        for record in group if isinstance(group, list) else (group,):
            field = names.get(record["entity_id"])
            if field:
                stamp = instant(record.get("last_updated") or record.get("last_changed"))
                yield stamp, field, _value(field, record["state"])


def readings(events):
    """Convert sparse changes in receipt order into one record per source update."""
    values = {}
    anchor = None

    def current():
        def number(key):
            return Decimal(values[key]) if values.get(key) is not None else None

        return Reading(source=instant(values["source"]), received=received,
                       soc=number("soc"), plug=values.get("plug"), charge=values.get("charge"),
                       remaining=number("remaining"),
                       remaining_at=instant(values["remaining_at"]) if values.get("remaining_at") else None)

    for stamp, field, value in events:
        if anchor and (stamp > anchor + SETTLE or field == "source"):
            yield current()
            anchor = None
        if field == "source":
            if value is None:
                values.clear()
                continue
            anchor = stamp
        values[field] = value
        received = stamp
    if anchor:
        yield current()
