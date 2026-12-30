"""Optional transport for the isolated mobile lab. Excluded from the standard builds."""

import asyncio
from copy import deepcopy
import re

EVENT = "mobile_app_notification_action"
TIMEOUT = 5
TARGET = re.compile(r"mobile_app_[a-z0-9_]{1,128}")
TOKEN = re.compile(r"EV_TRIP_[A-Za-z0-9_-]{1,100}")


def _valid_payload(payload):
    """Only allow the bounded display fields produced by the local proposal engine."""
    if type(payload) is not dict or set(payload) != {"title", "message", "data"}:
        return False
    if payload["title"] != "Maison · Véhicule":
        return False
    message, data = payload["message"], payload["data"]
    if (type(message) is not str or not 1 <= len(message) <= 2048
            or message.strip().lower().startswith(("command_", "clear_notification",
                                                  "request_location_update", "remove_channel"))):
        return False
    if (type(data) is not dict or set(data) - {"tag", "actions"}
            or type(data.get("tag")) is not str or not re.fullmatch(r"ev-[a-f0-9]{24}", data["tag"])):
        return False
    if "actions" not in data:
        return True
    actions = data["actions"]
    if type(actions) is not list or len(actions) != 1 or type(actions[0]) is not dict:
        return False
    action = actions[0]
    return (set(action) == {"action", "title", "authenticationRequired"}
            and action["title"] == "Viser 100 % cette fois"
            and action["authenticationRequired"] is True
            and type(action["action"]) is str and bool(TOKEN.fullmatch(action["action"])))


async def async_send(hass, batch):
    """Consume only a just-committed batch, never the persisted preview queue."""
    total = len(batch)
    if not total or total > 12:
        return {"accepted": 0, "failed": total}

    async def send(recipient, payload):
        try:
            if recipient not in hass.services.async_services().get("notify", {}):
                return False
            async with asyncio.timeout(TIMEOUT):
                await hass.services.async_call("notify", recipient, payload, blocking=True)
            return True
        except Exception:
            # Even a timeout can follow a successful submission. Do not retry.
            return False

    jobs = {}
    for item in batch:
        if type(item) not in (tuple, list) or len(item) != 3:
            continue
        domain, recipient, payload = item
        if (domain == "notify" and type(recipient) is str and TARGET.fullmatch(recipient)
                and recipient not in jobs and _valid_payload(payload)):
            jobs[recipient] = deepcopy(payload)
    accepted = sum(await asyncio.gather(*(send(k, v) for k, v in jobs.items())))
    return {"accepted": accepted, "failed": total - accepted}


def async_listen(hass, instance, callback):
    """Subscribe synchronously. The callback must consume and revalidate the offer atomically."""
    subscribed = True
    lock = asyncio.Lock()

    def current(action):
        return (subscribed and instance.active
                and instance.maison_alerts.get("offer") == action)

    async def receive(event):
        action = event.data.get("action")
        user_id = getattr(event.context, "user_id", None)
        if not (type(action) is str and TOKEN.fullmatch(action) and user_id and current(action)):
            return
        async with lock:
            if not current(action):
                return
            user = await hass.auth.async_get_user(user_id)
            if (user and user.id == user_id and user.is_active and user.is_admin
                    and not user.system_generated and current(action)):
                await callback(action)

    remove = hass.bus.async_listen(EVENT, receive)

    def unsubscribe():
        nonlocal subscribed
        if subscribed:
            subscribed = False
            remove()

    return unsubscribe
