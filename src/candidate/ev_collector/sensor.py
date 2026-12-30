"""One lightweight, push-based operational indicator. No per-trip attributes."""

from homeassistant.components.sensor import SensorEntity
from homeassistant.const import EntityCategory
from homeassistant.helpers.device_registry import DeviceInfo

from .const import DOMAIN


async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([CollectorHealth(entry)])


class CollectorHealth(SensorEntity):
    _attr_should_poll = False
    _attr_has_entity_name = True
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_translation_key = "health"
    _attr_icon = "mdi:database-eye"

    def __init__(self, entry):
        self._collector = entry.runtime_data
        self._attr_unique_id = entry.entry_id + "_health"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)}, name="Maison EV")

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self._collector.subscribe(self.async_write_ha_state)
        self.async_on_remove(lambda: self._collector.subscribe(None))

    @property
    def native_value(self):
        state = self._collector.health
        return "source_missing" if state == "unavailable" else state

    @property
    def extra_state_attributes(self):
        return self._collector.diagnostics | {"tracking": self._collector.report.get("tracking", "uncertain")}
