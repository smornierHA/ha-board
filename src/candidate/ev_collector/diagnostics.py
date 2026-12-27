"""Technical counters only. No raw observations, dates, locations or identifiers."""


async def async_get_config_entry_diagnostics(hass, entry):
    collector = entry.runtime_data
    report = collector.report
    return {
        "health": collector.health, "fault": collector.fault,
        "recovery": collector.recovery, "invalid": collector.invalid,
        "dropped": collector.dropped, "pending": collector.pending,
        "conflicts": len(report.get("conflicts", [])),
        "deferred": len(report.get("deferred", [])),
        "sessions": len(report.get("history", [])),
    }
