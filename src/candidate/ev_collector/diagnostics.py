"""Technical counters only. No raw observations, dates, locations or identifiers."""


async def async_get_config_entry_diagnostics(hass, entry):
    collector = entry.runtime_data
    return {
        **collector.diagnostics, "health": collector.health, "fault": collector.fault,
        "pending": collector.pending,
    }
