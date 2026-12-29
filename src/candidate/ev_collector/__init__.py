"""Passively record native Renault states. Optional local supervision and opt-in mobile delivery."""

import asyncio
from datetime import timedelta

from homeassistant.const import EVENT_HOMEASSISTANT_STOP, Platform
from homeassistant.core import callback
from homeassistant.exceptions import ConfigEntryNotReady
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.event import async_track_state_change_event, async_track_time_interval

from .const import DOMAIN, resolve
from .edition import DELIVERY, MAISON
from .ev_charging.collector import Collector, policy, projected_state

if MAISON:
    from . import maison

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PLATFORMS = (Platform.SENSOR,)


async def async_setup(hass, config):
    hass.data.setdefault(DOMAIN, {})
    if MAISON:
        await maison.async_setup(hass)
    return True


def _history_query(hass, mapping):
    if "recorder" not in hass.config.components:
        return None
    from homeassistant.components.recorder import get_instance, history

    def query(start, end):
        records = history.get_significant_states(
            hass, start, end, entity_ids=list(mapping.values()),
            include_start_time_state=False, significant_changes_only=False,
            minimal_response=False, no_attributes=False)
        return [(entity, value, state.last_updated)
                for entity, states in records.items() for state in states
                if (value := projected_state(mapping, entity, state)) is not None]

    async def recover(start, end):
        async with asyncio.timeout(15):
            return await get_instance(hass).async_add_executor_job(query, start, end)

    return recover


async def _reload(hass, entry):
    await hass.config_entries.async_reload(entry.entry_id)


async def async_setup_entry(hass, entry):
    try:
        _, mapping = resolve(hass, entry.data["anchor"])
    except ValueError:
        raise ConfigEntryNotReady("Native Renault sensors unavailable") from None
    options = await hass.async_add_executor_job(policy, entry.options, hass.config.time_zone)
    collector = Collector(
        db_path=hass.config.path(DOMAIN, entry.entry_id + ".sqlite3"),
        vehicle="ev_" + entry.entry_id, mapping=mapping, options=options,
        execute=hass.async_add_executor_job, recover=_history_query(hass, mapping))
    if MAISON:
        await maison.async_prepare(hass, collector)
        collector.maison_readers = frozenset(entry.options.get("readers", ()))

    worker = None
    ready = False

    async def drain():
        while collector.pending and ready:
            await collector.async_refresh()
            if collector.error:
                break  # retry on the next timer or state event
            if MAISON and ready and not collector.pending:
                await maison.async_cycle(hass, collector)

    def capture(entity, state, removed_at=None):
        if state is None:
            collector.accept(entity, "unavailable", removed_at)
            return
        value = projected_state(mapping, entity, state)
        if value is None:
            collector.mark_restored(entity, state.last_updated)
        else:
            collector.accept(entity, value, state.last_updated)

    @callback
    def on_change(event):
        nonlocal worker
        capture(event.data["entity_id"], event.data["new_state"], event.time_fired)
        if ready and (worker is None or worker.done()):
            worker = hass.async_create_task(drain())

    async def tick(_now):
        if ready:
            await collector.async_tick()
            if MAISON and ready:
                await maison.async_cycle(hass, collector)

    unsubscribe = async_track_state_change_event(hass, list(mapping.values()), on_change)
    for entity in mapping.values():
        state = hass.states.get(entity)
        if state is not None:
            capture(entity, state)
        else:
            collector.mark_restored(entity)
    try:
        await collector.async_start()
        if collector.error:
            raise ConfigEntryNotReady("Local EV database unavailable")
        if MAISON:
            await maison.async_cycle(hass, collector, dispatch=False)
        entry.runtime_data = collector
        hass.data[DOMAIN][entry.entry_id] = collector
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    except BaseException:
        unsubscribe()
        hass.data[DOMAIN].pop(entry.entry_id, None)
        await collector.async_stop()
        raise

    if MAISON:
        maison.attach_lab_listener(hass, entry, collector)
    if DELIVERY:
        maison.delivery.attach(hass, entry, collector)
    ready = True
    if collector.pending:
        worker = hass.async_create_task(drain())
    cancel_timer = async_track_time_interval(hass, tick, timedelta(seconds=30))

    def detach():
        nonlocal ready
        if ready:
            ready = False
            unsubscribe()
            cancel_timer()
            if DELIVERY:
                maison.delivery.stop(collector)

    async def shutdown(_event):
        detach()
        await collector.async_stop()

    collector.detach = detach
    entry.async_on_unload(detach)
    entry.async_on_unload(hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, shutdown))
    entry.async_on_unload(entry.add_update_listener(_reload))
    return True


async def async_unload_entry(hass, entry):
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    collector = hass.data[DOMAIN].pop(entry.entry_id)
    collector.detach()
    await collector.async_stop()
    return True
