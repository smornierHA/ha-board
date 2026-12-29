"""Local, ephemeral proximity check for a new charging session only."""

from datetime import datetime, timedelta
from math import asin, cos, isfinite, radians, sin, sqrt


_AGE = timedelta(minutes=10)
_NEAR_START = timedelta(minutes=5)
_LEAD = timedelta(seconds=5)


def _pair(hass, anchor):
    """Resolve both native entities by registry identity, never by display name."""
    from homeassistant.helpers import entity_registry as er

    registry = er.async_get(hass)
    battery = registry.async_get(anchor)
    if (not battery or not battery.device_id or not battery.config_entry_id
            or battery.platform != "renault" or battery.disabled_by is not None
            or not anchor.startswith("sensor.") or not battery.unique_id.endswith("_battery_level")):
        return None
    trackers, clocks = [], []
    for item in er.async_entries_for_device(registry, battery.device_id):
        if (item.device_id != battery.device_id or item.platform != "renault"
                or item.config_entry_id != battery.config_entry_id or item.disabled_by is not None):
            continue
        if item.entity_id.startswith("device_tracker."):
            trackers.append(item.entity_id)
        elif (item.entity_id.startswith("sensor.")
              and item.unique_id.endswith("_location_last_activity")):
            clocks.append(item.entity_id)
    if len(trackers) == len(clocks) == 1:
        return hass.states.get(trackers[0]), hass.states.get(clocks[0])
    return None


def _number(value):
    if type(value) not in (int, float) or not isfinite(value):
        raise ValueError
    return value


def _point(attrs):
    lat, lon = _number(attrs["latitude"]), _number(attrs["longitude"])
    if not (-90 <= lat <= 90 and -180 <= lon <= 180) or (lat == lon == 0):
        raise ValueError
    return radians(lat), radians(lon)


def _inside(attrs, zone):
    if attrs.get("source_type") != "gps" or zone.get("passive"):
        return False
    accuracy = _number(attrs["gps_accuracy"])
    zones = attrs.get("in_zones")
    # Renault can report 0 for unknown accuracy. Never interpret it as a
    # precise fix. Require unambiguous HA zone membership in that case.
    if accuracy < 0:
        return False
    if zones is not None or not accuracy:
        if not isinstance(zones, (list, tuple, set, frozenset)) or set(zones) != {"zone.home"}:
            return False
    lat1, lon1 = _point(attrs)
    lat2, lon2 = _point(zone)
    half_chord = sin((lat2 - lat1) / 2)**2 + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2)**2
    distance = 12_742_000 * asin(sqrt(half_chord))
    return distance + accuracy < min(25, _number(zone["radius"]) / 3)


def detect(hass, instance) -> bool:
    """Return only a boolean. Any missing or ambiguous evidence means manual choice."""
    try:
        report = instance.report
        live = report.get("live")
        if (not live or live["location"] != "unknown" or report["state"] != "charging"
                or report["last_plug"] != "plugged" or report["last_charge"] != "charge_in_progress"
                or not instance.data_available or instance.health != "listening" or instance.pending):
            return False
        now, start, source = instance._now(), live["start"], report["last_source"]
        if not now - _AGE < start <= source <= now + _LEAD:
            return False
        pair = _pair(hass, instance.mapping["soc"])
        if not pair:
            return False
        tracker, clock = pair
        home = hass.states.get("zone.home")
        if (any(not state or state.attributes.get("restored") for state in (tracker, clock, home))
                or tracker.state != "home" or not home.state.isdecimal()):
            return False
        measured = datetime.fromisoformat(clock.state)
        # A fresh HA reception alone cannot make an old GPS fix current.
        if (abs(measured - start) > _NEAR_START or not now - _AGE < measured <= now + _LEAD
                or not measured - _LEAD <= clock.last_updated <= now
                or not measured - _LEAD <= getattr(tracker, "last_reported", tracker.last_updated) <= now):
            return False
        return _inside(tracker.attributes, home.attributes)
    except Exception:
        # Optional evidence must neither interrupt collection nor leak location
        # or registry data through parser errors, logs or diagnostics.
        return False
