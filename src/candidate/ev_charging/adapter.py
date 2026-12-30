"""Read-only projection of Renault entity states. No API credentials, polling or actions."""

from dataclasses import dataclass, replace
from datetime import datetime, timedelta
from decimal import Decimal
from itertools import groupby
import re

from .detection import Reading, UNKNOWN, explicit
from .pricing import _number, _utc


FIELDS = {"source", "soc", "plug", "charge", "remaining", "remaining_at"}
# The detailed cable/charge entities can arrive seconds apart in a single HA cycle.
SETTLE = timedelta(seconds=8)
# Only an explicit terminal frame can accept a trailing level.
FINAL_LEVEL_GRACE = timedelta(seconds=30)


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


@dataclass(frozen=True)
class Terminal:
    """HA receipt times within a single source cycle."""

    signal: datetime
    level: datetime | None
    removed_after_stop: bool = False

    @property
    def deadline(self):
        # A latched percentage may still belong to the previous source.
        if self.level is None or self.level < self.signal - SETTLE:
            return self.signal + FINAL_LEVEL_GRACE
        return self.signal + SETTLE

    @property
    def trailing(self):
        return self.level is not None and self.signal < self.level <= self.signal + FINAL_LEVEL_GRACE


def readings(events, *, terminals=None):
    """Emit one frame per source. Rebuild optional terminal evidence on replay."""
    values = {}
    seen = {}
    anchor = frame = terminal = None
    removed = False
    lost = disconnected = False

    def number(key):
        return Decimal(values[key]) if values.get(key) is not None else None

    # Process simultaneous changes atomically. In particular a new source owns
    # its level even if HA or SQLite returned the percentage first.
    for stamp, batch in groupby(events, key=lambda event: event[0]):
        fields = {key: value for _, key, value in batch}
        if anchor and ("source" in fields or stamp > anchor + SETTLE + FINAL_LEVEL_GRACE):
            yield frame
            anchor = frame = terminal = None
        # Stop evidence may arrive without an accompanying activity timestamp.
        # Carry it until the next complete source rather than linking across it.
        if fields.get("plug") == "unplugged" or fields.get("charge") in ("charge_ended", "not_in_charge"):
            disconnected = True
        if any(v is None for k, v in fields.items() if k in ("source", "soc", "plug", "charge")):
            lost = True
        if "source" in fields:
            if fields["source"] is None:
                values.clear()
                seen.clear()
                continue
            broken, boundary = lost, disconnected
            lost = disconnected = False
            anchor = stamp
            removed = False
        values.update(fields)
        seen.update(dict.fromkeys(fields, stamp))
        if anchor is None:
            continue
        if stamp <= anchor + SETTLE:
            previous = explicit(frame) if terminal else None
            frame = Reading(source=instant(values["source"]), received=stamp,
                            source_received=anchor, continuity_lost=broken, disconnected=boundary,
                            soc=number("soc"), plug=values.get("plug"), charge=values.get("charge"),
                            remaining=number("remaining"),
                            remaining_at=(instant(values["remaining_at"])
                                          if values.get("remaining_at") else None))
            status = explicit(frame)
            if status == "unplugged" and previous in ("idle", "unplugged"):
                removed |= previous == "idle"
            else:
                removed = False
                marker = {"unplugged": "plug", "idle": "charge"}.get(status)
                terminal = seen.get(marker)
                if terminal is not None and terminal < anchor - SETTLE:
                    terminal = None
        elif terminal and stamp <= terminal + FINAL_LEVEL_GRACE:
            # A cable withdrawal following an explicit stop corroborates it.
            # It must neither erase that stop nor extend its 30 s deadline.
            changed = any(k in fields and fields[k] != getattr(frame, k)
                          for k in ("charge", "plug"))
            if changed:
                if (values.get("plug") != "unplugged"
                        or values.get("charge") not in ("charge_ended", "not_in_charge")
                        or explicit(frame) not in ("idle", "unplugged")):
                    terminal = None
                    continue
                removed |= explicit(frame) == "idle"
                frame = replace(frame, received=stamp, plug="unplugged", charge=values["charge"])
            if "soc" in fields:
                frame = replace(frame, received=stamp, soc=number("soc"))
        else:
            continue
        # After withdrawal, a latched percentage from the previous source
        # is not evidence that the final level stayed unchanged.
        if removed and ("soc" not in seen or seen["soc"] < terminal - SETTLE):
            frame = replace(frame, soc=None)
        if terminals is not None:
            if terminal:
                level = seen.get("soc") if frame.soc is not None else None
                terminals[frame.source] = Terminal(terminal, level, removed)
            else:
                terminals.pop(frame.source, None)
    if anchor:
        yield frame
