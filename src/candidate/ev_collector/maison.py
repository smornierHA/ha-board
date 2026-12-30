"""Vehicle views for approved readers. Only administrators may change the local ledger."""

import asyncio
from copy import deepcopy
from dataclasses import asdict
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
import re
import sqlite3

from . import home_zone
from .edition import DELIVERY, MOBILE_LAB
if DELIVERY:
    from . import delivery
if MOBILE_LAB:
    from . import mobile
from .ev_charging.adapter import instant
from .ev_charging.alerts import alert_tick, default_alerts, validate_alerts
from .ev_charging.analysis import analyze
from .ev_charging.detection import MAX_AGE
from .ev_charging.history import History, describe_session
from .ev_charging.pricing import Tariff
from .ev_charging.report import Evidence
from .ev_charging.supervision import MODES, Settings

DOMAIN = "ev_collector"
PREFERENCES = {"mode", "daily", "manual", "vacation", "long_distance", "pre", "low",
               "critical", "recommend", "vacLow", "winter", "capacity", "efficiency", "tariffs", "notifications"}
FIELDS = {"start", "end", "start_soc", "end_soc", "partial", "location",
          "metered_kwh", "receipt_eur"}
NUMERIC = {"capacity_kwh", "efficiency", "start_soc", "end_soc", "observed_end_soc", "metered_kwh",
           "receipt_eur", "eur_per_kwh", "euros", "stored_kwh", "grid_kwh"}


class Conflict(ValueError):
    """The editor opened an earlier revision."""


def _wire(value, key=None):
    """SQLite stores exact decimals as strings. Convert only known numeric fields."""
    if isinstance(value, dict):
        return {k: _wire(v, k) for k, v in value.items()}
    if isinstance(value, (tuple, list)):
        return [_wire(v) for v in value]
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, Decimal) or (key in NUMERIC and isinstance(value, str)):
        return float(value)
    return value


def _number(value, lower, upper):
    if type(value) not in (int, float) or not lower <= value <= upper:
        raise ValueError("Invalid number")
    return Decimal(str(value))


def _default(options):
    target = int(options["target_soc"])
    # Preserve pre-existing small targets without invalidating the daily thresholds.
    daily = target if target > 50 else 80
    return dict(mode="daily" if target > 50 else "manual", daily=daily,
                manual=80 if target > 50 else target, vacation=50, long_distance=100,
                pre=daily-3, low=15, critical=10, recommend=30, vacLow=45, winter=True,
                capacity=float(options["capacity_kwh"]), efficiency=float(options["efficiency"] * 100),
                notifications=default_alerts(),
                tariffs=[{"since": t.since.astimezone(options["zone"]).date().isoformat(),
                          "rate": float(t.eur_per_kwh)} for t in options["tariffs"]])


def _policy(p, zone):
    if type(p) is not dict or set(p) != PREFERENCES or p["mode"] not in MODES:
        raise ValueError("Invalid preferences")
    validate_alerts(p["notifications"])
    settings = Settings(recommended=p["recommend"], low=p["low"], critical=p["critical"],
                        prealert=p["pre"], daily=p["daily"], long_distance=p["long_distance"],
                        vacation=p["vacation"], vacation_low=p["vacLow"], manual=p["manual"],
                        winter=p["winter"])
    if type(p["tariffs"]) is not list or len(p["tariffs"]) > 256:
        raise ValueError("Invalid tariff list")
    tariffs = {}
    for item in p["tariffs"]:
        if type(item) is not dict or set(item) != {"since", "rate"}:
            raise ValueError("Invalid tariff")
        day = date.fromisoformat(item["since"])
        if day.isoformat() != item["since"] or day in tariffs:
            raise ValueError("Duplicate or invalid local date")
        start = datetime(day.year, day.month, day.day, tzinfo=zone)
        tariffs[day] = Tariff(start, _number(item["rate"], 0, 20))
    return dict(capacity_kwh=_number(p["capacity"], 1, 300),
                efficiency=_number(p["efficiency"], 1, 100) / 100,
                target_soc=Decimal(settings.target(p["mode"])),
                tariffs=tuple(tariffs[k] for k in sorted(tariffs)))


def _revision(value):
    if type(value) is not int or value < 1:
        raise ValueError("Expected revision")
    return value


async def async_prepare(hass, instance, *, store=None):
    """Load this vehicle's policy before the first passive import."""
    if store is None:
        from homeassistant.helpers.storage import Store
        if not re.fullmatch(r"ev_[a-zA-Z0-9_-]+", instance.vehicle):
            raise ValueError("Invalid collector alias")
        store = Store(hass, 1, f"{DOMAIN}.maison.{instance.vehicle}",
                      private=True, atomic_writes=True)
    data = await store.async_load()
    if data is None:
        data = {"revision": 1, "preferences": _default(instance.options)}
    data = deepcopy(data)
    data["preferences"].setdefault("notifications", default_alerts())
    instance.maison_readers = frozenset()
    instance.maison_alerts = {}
    instance.alerts_since = instance._now()
    instance.maison_report = None
    instance.maison_analysis = instance.maison_forecast = None
    instance.maison_fault = False
    policy = _policy(data["preferences"], instance.options["zone"])
    instance.maison_revision = _revision(data["revision"])
    instance.maison_preferences = deepcopy(data["preferences"])
    instance.maison_store = store
    instance.maison_lock = asyncio.Lock()
    instance.options.update(policy)
    if DELIVERY:
        delivery.restore(instance, data)


async def _preferences(hass, instance, msg, *, bindings=None):
    if _revision(msg["revision"]) != instance.maison_revision:
        raise Conflict
    preferences = deepcopy(msg["preferences"])
    if DELIVERY:
        enabled = preferences.pop("delivery", instance.push_enabled)
    policy = _policy(preferences, instance.options["zone"])
    n = preferences["notifications"]
    recipients, sensors = _catalogue(hass)
    if (set(n["recipients"]) - set(recipients) or (n["temperature"] and n["temperature"] not in sensors)
            or (n["enabled"] and not n["recipients"])):
        raise ValueError("Select an available mobile target and temperature sensor")
    revision = instance.maison_revision + 1
    data = {"revision": revision, "preferences": preferences}
    if DELIVERY:
        data["delivery"] = await delivery.gate(
            hass, instance, preferences, enabled, instance.push_bindings if bindings is None else bindings)
    store = instance.maison_store
    await store.async_save(data)
    # A Store write failure can be logged without propagating an exception.
    if await store.async_load() != data:
        raise OSError("Unconfirmed preferences")
    instance.options.update(policy)
    instance.maison_revision, instance.maison_preferences = revision, preferences
    if DELIVERY:
        instance.push_enabled = enabled
        instance.push_bindings = data["delivery"]["bindings"]


def _session(path, vehicle, policy, msg):
    op = msg["operation"]
    fields = msg.get("fields", {})
    if (type(fields) is not dict or fields.keys() - FIELDS
            or ("start" in fields) != ("end" in fields)):
        raise ValueError("Invalid session fields")
    fields = fields.copy()
    if "start" in fields:
        for key in ("start", "end"):
            if not isinstance(fields[key], str) or "T" not in fields[key]:
                raise ValueError("Expected ISO instant")
            fields[key] = instant(fields[key])
        if fields["end"] > datetime.now(UTC) or fields["start"] >= fields["end"]:
            raise ValueError("Invalid session interval")
    if "partial" in fields and type(fields["partial"]) is not bool:
        raise ValueError("Invalid partial flag")
    for key in ("metered_kwh", "receipt_eur", "start_soc", "end_soc"):
        if fields.get(key) is not None:
            fields[key] = _number(fields[key], 0, 100 if key.endswith("_soc") else 10000)
    with History(path) as db:
        if op == "add":
            if "start" not in fields or "reference" in msg or "expected_revision" in msg:
                raise ValueError("Expected a new session")
            fields.update({key: policy[key] for key in ("capacity_kwh", "efficiency")})
            fields["tariffs"] = [asdict(rate) for rate in policy["tariffs"]]
            db.add(vehicle, **fields)
            return
        if op not in ("edit", "exclude", "restore") or (op == "edit") != bool(fields):
            raise ValueError("Invalid operation")
        ref, expected = msg["reference"], _revision(msg["expected_revision"])
        if not isinstance(ref, str) or len(db.audit(vehicle, ref)) != expected:
            raise Conflict
        db.revise(vehicle, ref, expected, op, **fields)


def _place(path, vehicle, mapping, policy, now, evidence):
    """Use the same atomic import and ev_places constraints as a passive replay."""
    with History(path) as db:
        return db.import_states(vehicle=vehicle, mapping=mapping, states=(), as_of=now,
                         evidence=(evidence,), **policy)


def _declare_end(path, vehicle, mapping, policy, now, values):
    with History(path) as db:
        db.import_states(vehicle=vehicle, mapping=mapping, states=(), as_of=now,
                         confirmation=values, **policy)


async def _confirm_end(hass, instance, msg):
    """Use a freshly replayed snapshot. Never call a vehicle or delivery service."""
    report, now = instance.report, instance._now()
    live = report.get("live") or report.get("last_live")
    if (instance.pending or instance.error or instance.health == "review"
            or not live or not describe_session(dict(report), now)["can_confirm_end"]
            or instant(msg["start"]) != live["start"] or instant(msg["last"]) != live["last"]):
        raise Conflict
    values = dict(start=live["start"], last=live["last"], end=instant(msg["end"]),
                  end_soc=_number(msg["end_soc"], 0, 100))
    await hass.async_add_executor_job(_declare_end, instance.db_path, instance.vehicle,
                                      dict(instance.mapping), dict(instance.options), now, values)


def _diagnostics(instance):
    """Only summary flags and counts. Keep HA entities and internal errors private."""
    raw = instance.diagnostics
    partial = [row for row in instance.report.get("history", ())
               if row.get("partial") and not row.get("excluded")]
    missing = sum(row.get("reason") == "terminal_level_missing" for row in partial)
    return {
        "health": instance.health, "active": raw["active"], "data_available": raw["data_available"],
        "pending": instance.pending, "missing_count": len(raw["missing_fields"]),
        "terminal_missing": missing, "partial_sessions": len(partial),
        "history_incomplete": bool(partial or raw["conflicts"] or raw["deferred"]
                                   or raw["dropped"] or raw["invalid"]
                                   or raw["recovery"] in ("failed", "limited")),
    }


async def _confirm_place(hass, instance, msg):
    if msg["location"] not in ("home", "public"):
        raise ValueError("Expected home or public")
    report, now = instance.report, instance._now()
    live = report.get("live")
    source = report.get("last_source")
    delayed = (instance.health == "stale" and report.get("tracking") == "delayed"
               and not instance.missing_fields and source and now - source < timedelta(hours=4))
    if (instance.pending or not live or report.get("live_conflict")
            or not (delayed or (instance.data_available and instance.health == "listening"
                                and report["state"] == "charging" and source
                                and timedelta() <= now - source < MAX_AGE))
            or live["start"].isoformat() != msg["start"] or live["location"] != "unknown"):
        raise Conflict
    await hass.async_add_executor_job(_place, instance.db_path, instance.vehicle,
                                      dict(instance.mapping), dict(instance.options), now,
                                      Evidence(live["start"], msg["location"]))


def _allowed(user, instance):
    """Both the vehicle grant and HA entity permissions are required."""
    return bool(user is not None and getattr(user, "is_active", False)
                and not getattr(user, "system_generated", True)
                and user.id in instance.maison_readers
                and all(user.permissions.check_entity(sensor, "read")
                        for sensor in instance.mapping.values()))


def _require_reader(handler):
    from functools import wraps
    from homeassistant.exceptions import Unauthorized

    @wraps(handler)
    def authorize(hass, connection, msg):
        user = connection.user
        if not user or not user.is_admin:
            entries = hass.data.get(DOMAIN, {})
            key = msg.get("entry_id")
            if key is None and len(entries) == 1:
                key = next(iter(entries))
            if key not in entries or not _allowed(user, entries[key]):
                raise Unauthorized
        handler(hass, connection, msg)

    return authorize


def _catalogue(hass):
    """Look up registered choices only. Never invoke a service or refresh a device."""
    services = hass.services.async_services().get("notify", {}) if hasattr(hass, "services") else {}
    names = sorted(s for s in services if re.fullmatch(r"mobile_app_[a-z0-9_]{1,128}", s))
    sensors = hass.states.async_all("sensor") if hasattr(hass, "states") else ()
    temperatures = sorted(state.entity_id for state in sensors
                          if state.attributes.get("unit_of_measurement") == "°C"
                          and state.attributes.get("device_class") == "temperature")
    return names, temperatures


def _temperature(hass, instance):
    entity = instance.maison_preferences["notifications"]["temperature"]
    state = hass.states.get(entity) if entity and hasattr(hass, "states") else None
    if (not state or state.attributes.get("unit_of_measurement") != "°C"
            or state.attributes.get("device_class") != "temperature" or state.attributes.get("restored")):
        return None, None
    try:
        value = float(state.state)
    except (ValueError, TypeError):
        return None, None
    if not -90 <= value <= 65 or not timedelta() <= instance._now()-state.last_updated < MAX_AGE:
        return None, None
    return value, state.last_updated


async def _cycle(hass, instance, response=None, *, dispatch=False):
    """Called under both locks. A failure of optional features never stops collection."""
    if not instance.active or instance.error or instance.pending:
        instance.maison_alerts = {}
        return
    now = instance._now()
    temp, observed = _temperature(hass, instance)
    report = instance.report
    try:
        if home_zone.detect(hass, instance):
            proof = Evidence(report["live"]["start"], "home", location_source="zone")
            update = await hass.async_add_executor_job(
                _place, instance.db_path, instance.vehicle, dict(instance.mapping),
                dict(instance.options), now, proof)
            if update.get("live") and instance.report is report:
                report = instance.report = report | {"live": update["live"]}
        old_target = instance.maison_alerts.get("target")
        batch = []

        def capture(domain, name, data):
            batch.append((domain, name, data))

        alerts = await hass.async_add_executor_job(
            alert_tick, instance.db_path, instance.vehicle, instance.maison_preferences,
            report, _diagnostics(instance), now, temp, observed, response,
            instance.options["zone"], capture if MOBILE_LAB or (DELIVERY and dispatch) else None,
            instance.alerts_since)
        instance.maison_alerts = alerts
        if DELIVERY and dispatch and batch:
            delivery.dispatch(hass, instance, batch)
        if MOBILE_LAB and batch:
            # Newly committed items only. Never drain historical preview rows.
            alerts["delivery"] = await mobile.async_send(hass, batch)
        if instance.maison_report is not report or old_target != alerts["target"]:
            instance.maison_analysis, instance.maison_forecast = await hass.async_add_executor_job(
                analyze, instance.db_path, instance.vehicle, report, instance.data_available,
                alerts["target"])
            instance.maison_report = report
        instance.maison_fault = False
    except (OSError, sqlite3.Error, ArithmeticError, ValueError, TypeError, KeyError, OverflowError):
        instance.maison_fault = True
        instance.maison_alerts = {}
        instance.maison_report = None
        instance.maison_analysis = instance.maison_forecast = None


async def async_cycle(hass, instance, *, dispatch=True):
    """Also run on a timer so that a silent outage needs no open browser."""
    async with instance.maison_lock:
        async with instance.lock:
            await _cycle(hass, instance, dispatch=dispatch)


async def _snapshot(hass, instance, key, admin):
    report = instance.report
    alerts = dict(instance.maison_alerts)
    target = alerts.get("target")
    current = instance.maison_report is report
    diagnostics = _diagnostics(instance)
    clean = (instance.data_available and not instance.error and not instance.pending
             and instance.health == "listening")
    if not current and not instance.error and not instance.maison_fault:
        instance.maison_analysis, instance.maison_forecast = await hass.async_add_executor_job(
            analyze, instance.db_path, instance.vehicle, report, clean, target)
        instance.maison_report = report
    forecast = instance.maison_forecast if clean else None
    if forecast:
        seconds = (instant(forecast["eta"]) - instance._now()).total_seconds()
        forecast = (dict(forecast, minutes=int(-(-seconds // 60))) if seconds > 0 else None)
    prefs = dict(instance.maison_preferences)
    if not admin:
        prefs.pop("notifications", None)
        alerts = {k: v for k, v in alerts.items() if k in ("override_start", "target")}
    recipients, sensors = _catalogue(hass) if admin else ([], [])
    public = describe_session({k: v for k, v in report.items() if k != "vehicle"}, instance._now())
    if not admin or instance.pending or instance.error or instance.health == "review":
        public["can_confirm_end"] = False
    return await hass.async_add_executor_job(_wire, {
        **({"delivery": delivery.status(instance, admin_card=True)} if DELIVERY and admin else {}),
        "entry_id": key, "revision": instance.maison_revision, "can_admin": admin,
        "preferences": prefs, "report": public,
        "error": instance.error, "diagnostics": diagnostics, "analysis": instance.maison_analysis,
        "forecast": forecast, "alerts": alerts, "supervision_error": instance.maison_fault,
        "recipients": recipients, "temperatures": sensors,
        "temperature_c": _temperature(hass, instance)[0] if admin else None,
    })


async def async_request(hass, msg, *, viewer=None):
    """Route a validated admin request. Never select a vehicle implicitly for a write."""
    action = msg["type"]
    instances = hass.data.get(DOMAIN, {})
    key = msg.get("entry_id")
    if key is None and action == DOMAIN + "/view" and len(instances) == 1:
        key = next(iter(instances))
    if key not in instances:
        raise LookupError("Select an active collector")
    instance = instances[key]
    if viewer is not None and (action != DOMAIN + "/view" or not _allowed(viewer, instance)):
        raise LookupError("Not authorized")
    async with instance.maison_lock:
        if action in (DOMAIN + "/place", DOMAIN + "/answer", DOMAIN + "/confirm_end"):
            # Consume a terminal event even when the background worker has not run yet.
            await instance.async_tick()
        async with instance.lock:
            if instances.get(key) is not instance:
                raise LookupError("Collector unloaded")
            if action != DOMAIN + "/view" and not instance.active:
                raise Conflict
            if action == DOMAIN + "/preferences":
                await _preferences(hass, instance, msg)
            elif action == DOMAIN + "/place":
                await _confirm_place(hass, instance, msg)
            elif action == DOMAIN + "/confirm_end":
                await _confirm_end(hass, instance, msg)
            elif action == DOMAIN + "/session":
                await hass.async_add_executor_job(_session, instance.db_path, instance.vehicle,
                                                  dict(instance.options), msg)
            elif action == DOMAIN + "/answer":
                if not re.fullmatch(r"EV_TRIP_[A-Za-z0-9_-]{1,100}", msg["action"]):
                    raise ValueError("Invalid answer")
            elif action != DOMAIN + "/view":
                raise ValueError("Unknown command")
        if action not in (DOMAIN + "/view", DOMAIN + "/answer"):
            # Collector.async_refresh acquires its own lock. Never re-enter it here.
            await instance.async_refresh()
        async with instance.lock:
            if instances.get(key) is not instance:
                raise LookupError("Collector unloaded")
            answer = msg["action"] if action == DOMAIN + "/answer" else None
            if action != DOMAIN + "/view":
                await _cycle(hass, instance, answer)
            if answer is not None and instance.maison_alerts.get("reply") != "accepted":
                raise Conflict
            return await _snapshot(hass, instance, key, viewer is None)


async def _dispatch(hass, connection, msg):
    try:
        viewer = None if connection.user.is_admin else connection.user
        result = await async_request(hass, msg, viewer=viewer)
    except Conflict:
        connection.send_error(msg["id"], "conflict", "Version dépassée. Actualisez la fiche.")
    except KeyError:
        connection.send_error(msg["id"], "invalid_format", "Information manquante.")
    except LookupError:
        connection.send_error(msg["id"], "not_found", "Sélectionnez un véhicule disponible.")
    except (ValueError, TypeError, ArithmeticError):
        connection.send_error(msg["id"], "invalid_format", "Vérifiez les valeurs et les dates.")
    except (OSError, sqlite3.Error):
        connection.send_error(msg["id"], "storage_error", "Écriture non confirmée. Relisez la fiche.")
    else:
        connection.send_result(msg["id"], result)


def attach_lab_listener(hass, entry, instance):
    """Used only by the isolated transport contract. Not present in either distributed profile."""
    if not MOBILE_LAB:
        return

    async def accept(action):
        if hass.data.get(DOMAIN, {}).get(entry.entry_id) is not instance:
            return
        try:
            await async_request(hass, {"type": DOMAIN + "/answer", "entry_id": entry.entry_id,
                                       "action": action})
        except (ValueError, LookupError, OSError, sqlite3.Error):
            return

    entry.async_on_unload(mobile.async_listen(hass, instance, accept))


async def async_setup(hass):
    """Only bundled and registered in the opt-in Maison build."""
    try:
        import probatio as vol
    except ImportError:
        import voluptuous as vol
    from homeassistant.components import websocket_api as ws

    if DELIVERY:
        delivery.register(hass, vol)
    for command, args in (
        ("view", {vol.Optional("entry_id"): str}),
        ("answer", {vol.Required("entry_id"): str, vol.Required("action"): str}),
        ("preferences", {vol.Required("entry_id"): str, vol.Required("revision"): int,
                         vol.Required("preferences"): dict}),
        ("place", {vol.Required("entry_id"): str, vol.Required("start"): str,
                   vol.Required("location"): vol.In(("home", "public"))}),
        ("confirm_end", {vol.Required("entry_id"): str, vol.Required("start"): str,
                         vol.Required("last"): str, vol.Required("end"): str,
                         vol.Required("end_soc"): vol.Any(int, float)}),
        ("session", {vol.Required("entry_id"): str,
                     vol.Required("operation"): vol.In(("add", "edit", "exclude", "restore")),
                     vol.Optional("fields"): dict, vol.Optional("reference"): str,
                     vol.Optional("expected_revision"): int}),
    ):
        schema = {vol.Required("type"): f"{DOMAIN}/{command}", **args}
        guard = _require_reader if command == "view" else ws.require_admin
        handler = ws.websocket_command(schema)(guard(ws.async_response(_dispatch)))
        ws.async_register_command(hass, handler)
