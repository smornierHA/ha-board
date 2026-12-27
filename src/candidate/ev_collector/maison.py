"""Optional admin-only access to local EV preferences and the charge ledger."""

import asyncio
from copy import deepcopy
from dataclasses import asdict
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
import re
import sqlite3

from .ev_charging.adapter import instant
from .ev_charging.detection import MAX_AGE
from .ev_charging.history import History
from .ev_charging.pricing import Tariff
from .ev_charging.report import Evidence
from .ev_charging.supervision import MODES, Settings

DOMAIN = "ev_collector"
PREFERENCES = {"mode", "daily", "manual", "vacation", "long_distance", "pre", "low",
               "critical", "recommend", "vacLow", "winter", "capacity", "efficiency", "tariffs"}
FIELDS = {"start", "end", "start_soc", "end_soc", "partial", "location",
          "metered_kwh", "receipt_eur"}
NUMERIC = {"capacity_kwh", "efficiency", "start_soc", "end_soc", "metered_kwh",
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
                tariffs=[{"since": t.since.astimezone(options["zone"]).date().isoformat(),
                          "rate": float(t.eur_per_kwh)} for t in options["tariffs"]])


def _policy(p, zone):
    if type(p) is not dict or set(p) != PREFERENCES or p["mode"] not in MODES:
        raise ValueError("Invalid preferences")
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
    policy = _policy(data["preferences"], instance.options["zone"])
    instance.maison_revision = _revision(data["revision"])
    instance.maison_preferences = deepcopy(data["preferences"])
    instance.maison_store = store
    instance.maison_lock = asyncio.Lock()
    instance.options.update(policy)


async def _preferences(instance, msg):
    if _revision(msg["revision"]) != instance.maison_revision:
        raise Conflict
    preferences = deepcopy(msg["preferences"])
    policy = _policy(preferences, instance.options["zone"])
    revision = instance.maison_revision + 1
    data = {"revision": revision, "preferences": preferences}
    store = instance.maison_store
    await store.async_save(data)
    # A Store write failure can be logged without propagating an exception.
    if await store.async_load() != data:
        raise OSError("Unconfirmed preferences")
    instance.options.update(policy)
    instance.maison_revision, instance.maison_preferences = revision, preferences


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
        db.import_states(vehicle=vehicle, mapping=mapping, states=(), as_of=now,
                         evidence=(evidence,), **policy)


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
    if (not instance.data_available or instance.health != "listening" or instance.pending or not live
            or report["state"] not in ("charging", "probable")
            or source is None or not timedelta() <= now - source < MAX_AGE
            or live["start"].isoformat() != msg["start"] or live["location"] != "unknown"):
        raise Conflict
    await hass.async_add_executor_job(_place, instance.db_path, instance.vehicle,
                                      dict(instance.mapping), dict(instance.options), now,
                                      Evidence(live["start"], msg["location"]))


async def async_request(hass, msg):
    """Route a validated admin request. Never select a vehicle implicitly for a write."""
    action = msg["type"]
    instances = hass.data.get(DOMAIN, {})
    key = msg.get("entry_id")
    if key is None and action == DOMAIN + "/view" and len(instances) == 1:
        key = next(iter(instances))
    if key not in instances:
        raise LookupError("Select an active collector")
    instance = instances[key]
    async with instance.maison_lock:
        if action == DOMAIN + "/place":
            # Consume a terminal event even when the background worker has not run yet.
            await instance.async_tick()
        async with instance.lock:
            if instances.get(key) is not instance:
                raise LookupError("Collector unloaded")
            if action != DOMAIN + "/view" and not instance.active:
                raise Conflict
            if action == DOMAIN + "/preferences":
                await _preferences(instance, msg)
            elif action == DOMAIN + "/place":
                await _confirm_place(hass, instance, msg)
            elif action == DOMAIN + "/session":
                await hass.async_add_executor_job(_session, instance.db_path, instance.vehicle,
                                                  dict(instance.options), msg)
            elif action != DOMAIN + "/view":
                raise ValueError("Unknown command")
        if action != DOMAIN + "/view":
            # Collector.async_refresh acquires its own lock. Never re-enter it here.
            await instance.async_refresh()
        # The collector publishes a new immutable snapshot on every successful import.
        return await hass.async_add_executor_job(_wire, {
            "entry_id": key, "revision": instance.maison_revision,
            "preferences": instance.maison_preferences, "report": instance.report,
            "error": instance.error, "diagnostics": _diagnostics(instance),
        })


async def _dispatch(hass, connection, msg):
    try:
        result = await async_request(hass, msg)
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


async def async_setup(hass):
    """Only bundled and registered in the opt-in Maison build."""
    try:
        import probatio as vol
    except ImportError:
        import voluptuous as vol
    from homeassistant.components import websocket_api as ws

    for command, args in (
        ("view", {vol.Optional("entry_id"): str}),
        ("preferences", {vol.Required("entry_id"): str, vol.Required("revision"): int,
                         vol.Required("preferences"): dict}),
        ("place", {vol.Required("entry_id"): str, vol.Required("start"): str,
                   vol.Required("location"): vol.In(("home", "public"))}),
        ("session", {vol.Required("entry_id"): str,
                     vol.Required("operation"): vol.In(("add", "edit", "exclude", "restore")),
                     vol.Optional("fields"): dict, vol.Optional("reference"): str,
                     vol.Optional("expected_revision"): int}),
    ):
        schema = {vol.Required("type"): f"{DOMAIN}/{command}", **args}
        handler = ws.websocket_command(schema)(ws.require_admin(ws.async_response(_dispatch)))
        ws.async_register_command(hass, handler)
