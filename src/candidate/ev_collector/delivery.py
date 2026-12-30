"""Opt-in Companion delivery. No test sends, queue replay or vehicle actions."""

import asyncio
from copy import deepcopy
import re

DOMAIN = "ev_collector"
SERVICE = "configure_delivery"
PRESET = ("started", "finished", "prealert", "target")
NAME = re.compile(r"mobile_app_[a-z0-9_]{1,128}")
TIMEOUT = 8


def _registration(hass, recipient):
    """Match exactly one current app registration and its actual notify routing."""
    from homeassistant.util import slugify

    if not isinstance(recipient, str) or not NAME.fullmatch(recipient):
        return None
    entries = [e for e in hass.config_entries.async_entries("mobile_app")
               if slugify("mobile_app_" + (e.data.get("device_name") or "")) == recipient]
    if len(entries) != 1 or not hass.services.has_service("notify", recipient):
        return None
    entry, = entries
    data = entry.data
    if (getattr(entry.state, "value", entry.state) != "loaded" or (data.get("os_name") or "").lower() != "ios"
            or not data.get("user_id") or not data.get("device_id") or not data.get("webhook_id")):
        return None
    notify = hass.data.get("mobile_app", {}).get("notify")
    if getattr(notify, "registered_targets", {}).get(recipient) != data["webhook_id"]:
        return None
    # Persist only non-secret identity bindings in this entry's private Store.
    return [entry.entry_id, data["device_id"], data["user_id"]]


async def resolve(hass, instance, recipient):
    from .maison import _allowed

    binding = _registration(hass, recipient)
    if not binding:
        return None
    owner = await hass.auth.async_get_user(binding[-1])
    if not owner or not owner.is_active or owner.system_generated:
        return None
    return binding if owner.is_admin or _allowed(owner, instance) else None


def restore(instance, data):
    gate = data.get("delivery", {})
    valid = (isinstance(gate, dict) and isinstance(gate.get("bindings"), dict)
             and len(gate["bindings"]) <= 12)
    instance.push_bindings = gate["bindings"] if valid else {}
    instance.push_enabled = bool(valid and gate.get("enabled") is True
                                 and instance.push_bindings
                                 and instance.maison_preferences["notifications"]["enabled"])
    instance.push_stats = {"accepted": 0, "failed": 0}
    instance.push_jobs = set()


def status(instance, *, admin_card=False):
    result = {"enabled": instance.push_enabled, "available": True, **instance.push_stats}
    if admin_card:
        result["approved"] = sorted(instance.push_bindings)
    else:
        n = instance.maison_preferences["notifications"]
        result.update(approved_count=len(instance.push_bindings), selected_count=len(n["recipients"]),
                      types=n["types"], private=n["private"], previews=n["enabled"],
                      revision=instance.maison_revision)
    return result


async def gate(hass, instance, preferences, enabled, bindings):
    """Editing a profile in Maison can never grant a new device permission."""
    profile = preferences["notifications"]
    if type(enabled) is not bool:
        raise ValueError("Invalid delivery mode")
    if enabled:
        if not profile["enabled"] or not profile["types"] or not profile["recipients"]:
            raise ValueError("Incomplete alert profile")
        for name in profile["recipients"]:
            if (not bindings.get(name)
                    or await resolve(hass, instance, name) != bindings[name]):
                raise ValueError("Unapproved or changed recipient")
    return {"enabled": enabled, "bindings": bindings}


async def configure(hass, call):
    """Admin-only status, revocation, or explicit enrollment after receipt."""
    from .maison import _preferences

    uid = call.context.user_id
    actor = await hass.auth.async_get_user(uid) if uid else None
    if not actor or not actor.is_active or not actor.is_admin or actor.system_generated:
        raise PermissionError
    req = call.data
    entries = hass.data[DOMAIN]
    key = req.get("entry_id") or (next(iter(entries)) if len(entries) == 1 else None)
    if not key or key not in entries:
        raise ValueError("Select exactly one active entry")
    instance = entries[key]
    async with instance.maison_lock, instance.lock:
        if not instance.active or entries.get(key) is not instance:
            raise ValueError("Inactive entry")
        name = req.get("recipient")
        if "enabled" not in req:
            info = status(instance)
            if name is not None:
                info["recipient_valid"] = bool(await resolve(hass, instance, name))
            return info
        preferences = deepcopy(instance.maison_preferences)
        n = preferences["notifications"]
        bindings = {}
        if req["enabled"] is True:
            if req.get("confirmed") is not True:
                raise ValueError("Receipt must be confirmed")
            names = req.get("recipients", [name])
            if (not names or len(names) > 12 or len(set(names)) != len(names)
                    or ("recipients" in req and name is not None)):
                raise ValueError("Invalid selection")
            for recipient in names:
                binding = await resolve(hass, instance, recipient)
                if not binding:
                    raise ValueError("Unknown mobile registration")
                bindings[recipient] = binding
            n.update(enabled=True, recipients=names, types=list(PRESET), private=True,
                     **{"from": "00:00", "until": "00:00"})
        elif req["enabled"] is False:
            n.update(enabled=False, recipients=[], temperature="")
        else:
            raise ValueError("Invalid mode")
        preferences["delivery"] = req["enabled"]
        await _preferences(hass, instance, {"preferences": preferences,
                                            "revision": instance.maison_revision}, bindings=bindings)
        return status(instance)


def register(hass, vol):
    from homeassistant.core import SupportsResponse
    from homeassistant.exceptions import ServiceValidationError, Unauthorized

    async def handler(call):
        try:
            result = await configure(hass, call)
        except PermissionError:
            raise Unauthorized(context=call.context) from None
        except (ValueError, KeyError, TypeError, OSError):
            raise ServiceValidationError("Check registration, confirmation and entry.") from None
        return result if call.return_response else None

    schema = vol.Schema({vol.Optional("entry_id"): str, vol.Optional("recipient"): str,
                         vol.Optional("recipients"): [str], vol.Optional("enabled"): bool,
                         vol.Optional("confirmed"): bool})
    hass.services.async_register(DOMAIN, SERVICE, handler, schema=schema,
                                 supports_response=SupportsResponse.OPTIONAL)


def _notification(payload, profile, admin):
    """Rebuild the display data. No arbitrary command or URL is forwarded."""
    tag = payload["data"]["tag"]
    if not re.fullmatch(r"ev-[a-f0-9]{24}", tag):
        raise ValueError("Invalid tag")
    data = {"tag": tag}
    message = "Une information sur la recharge est disponible dans Maison."
    if not profile["private"]:
        detail = payload["message"]
        if not isinstance(detail, str) or not 1 <= len(detail) <= 2048:
            raise ValueError("Invalid message")
        message = "Maison · " + detail
        if admin and "override" in profile["types"] and payload["data"].get("actions"):
            token = payload["data"]["actions"][0]["action"]
            if re.fullmatch(r"EV_TRIP_[A-Za-z0-9_-]{32}", token):
                data["actions"] = [{"action": token, "title": "Viser 100 % cette fois",
                                    "authenticationRequired": True}]
    return {"title": "Maison · Véhicule", "message": message, "data": data}


def dispatch(hass, instance, batch):
    """Consume only just-committed events. The network never holds collector locks."""
    if not instance.push_enabled or not batch or len(batch) > 12:
        return
    revision = instance.maison_revision
    profile = instance.maison_preferences["notifications"]
    unique = {name: data for domain, name, data in batch if domain == "notify"
              and name in profile["recipients"] and name in instance.push_bindings}
    if len(unique) != len(batch):
        instance.push_stats = {"accepted": 0, "failed": len(batch)}
        return

    async def send(name, data):
        try:
            async with asyncio.timeout(TIMEOUT):
                binding = await resolve(hass, instance, name)
                if not binding or binding != instance.push_bindings.get(name):
                    return False
                user = await hass.auth.async_get_user(binding[-1])
                if (not user or not user.is_active or not instance.active or not instance.push_enabled
                        or instance.maison_revision != revision or _registration(hass, name) != binding):
                    return False
                message = _notification(data, profile, user.is_admin)
                await hass.services.async_call("notify", name, message, blocking=True)
                return True
        except Exception:
            # A timeout can follow successful submission. Never retry.
            return False

    async def deliver():
        count = sum(await asyncio.gather(*(send(k, v) for k, v in unique.items())))
        if revision == instance.maison_revision:
            instance.push_stats = {"accepted": count, "failed": len(unique) - count}

    job = hass.async_create_task(deliver())
    instance.push_jobs.add(job)
    job.add_done_callback(instance.push_jobs.discard)


def attach(hass, entry, instance):
    """Only an active admin on an approved account may accept a current offer."""
    from .maison import async_request

    async def receive(event):
        uid, token = event.context.user_id, event.data.get("action")
        if not uid or not token or token != instance.maison_alerts.get("offer"):
            return
        profile = instance.maison_preferences["notifications"]
        if not instance.push_enabled or profile["private"] or not instance.active:
            return
        user = await hass.auth.async_get_user(uid)
        if not user or not user.is_admin or not user.is_active or user.system_generated:
            return
        for recipient in profile["recipients"]:
            binding = instance.push_bindings.get(recipient)
            if (binding and binding[-1] == uid and _registration(hass, recipient) == binding
                    and hass.data[DOMAIN].get(entry.entry_id) is instance):
                try:
                    await async_request(hass, {"type": DOMAIN+"/answer", "entry_id": entry.entry_id,
                                               "action": token})
                except (ValueError, LookupError, OSError):
                    pass
                return

    entry.async_on_unload(hass.bus.async_listen("mobile_app_notification_action", receive))


def stop(instance):
    instance.push_enabled = False
    for job in tuple(instance.push_jobs):
        job.cancel()
