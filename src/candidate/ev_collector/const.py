"""Stable HA entry contract. Never persist manufacturer identifiers."""

from homeassistant.helpers import entity_registry as er

DOMAIN = "ev_collector"
FIELDS = {
    "soc": "battery_level",
    "source": "battery_last_activity",
    "plug": "plug_state",
    "charge": "charge_state",
    "remaining": "charging_remaining_time",
}


def resolve(hass, anchor):
    """Match the five enabled native sensors of one Renault device."""
    registry = er.async_get(hass)
    battery = registry.async_get(anchor)
    if not battery or not battery.device_id:
        raise ValueError("Missing vehicle")
    mapping = {}
    for item in er.async_entries_for_device(registry, battery.device_id):
        if (item.platform != "renault" or not item.entity_id.startswith("sensor.")
                or item.config_entry_id != battery.config_entry_id):
            continue
        for field, key in FIELDS.items():
            if item.unique_id.endswith("_" + key):
                if field in mapping:
                    raise ValueError("Ambiguous sensor")
                mapping[field] = item.entity_id
    if mapping.keys() != FIELDS.keys() or battery.entity_id != mapping["soc"]:
        raise ValueError("Expected five native sensors")
    return battery.id, mapping
