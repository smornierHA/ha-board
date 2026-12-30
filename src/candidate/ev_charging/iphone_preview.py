"""Offline iPhone preview 0.6.0. No destination, transport, event listener or service."""

from dataclasses import dataclass, replace
from datetime import datetime, timedelta
from typing import Iterable

from .detection import MAX_AGE, Reading, replay
from .notifications import Preview
from .pricing import _utc
from .supervision import Context, Settings, simulate_trip_action, supervise


@dataclass(frozen=True)
class Access:
    """Synthetic caller permissions. The preview cannot grant these to itself."""

    enabled: bool = False
    unlocked: bool = False
    can_plan: bool = False

    def __post_init__(self):
        if not all(type(v) is bool for v in (self.enabled, self.unlocked, self.can_plan)):
            raise ValueError("Expected explicit permissions")


@dataclass(frozen=True)
class Screen:
    payload: dict | None
    codes: tuple[str, ...]
    memory: dict
    reply: str | None
    new_plan: Context | None


def _eligible(rows, now, settings, context, access, decision):
    """Require fresh positive evidence of the plug and the same ongoing session."""
    if not (access.enabled and access.unlocked and access.can_plan
            and settings.notifications_enabled and context.trip_action_supported
            and context.mode == decision.mode == "daily" and not context.manual_intervention
            and context.check is None and settings.long_distance == 100
            and context.location == "home" and context.location_at is not None
            and timedelta() <= now - context.location_at < MAX_AGE
            and decision.state == "charging" and not decision.anomalies
            and decision.target < 100 and decision.soc is not None and decision.soc < 100):
        return None
    state = replay(rows, at=now, max_points_per_hour=settings.max_points_per_hour)
    last = state.latest
    if (not state.current or not last or last.plug != "plugged"
            or last.charge != "charge_in_progress" or last.soc != decision.soc):
        return None
    return state.current.start.isoformat(), last.source


def _display(preview, access, offer):
    payload = preview.payload()
    data = payload["data"]
    if not access.unlocked:
        payload["message"] = "Une information sur la recharge est disponible dans Maison."
    if offer is None:
        data.pop("actions", None)
    else:
        data["actions"][0].update(action=offer["button"], authenticationRequired=True)
    return payload


def iphone_tick(readings: Iterable[Reading], *, at: datetime, slot: int,
                access: Access = Access(), context: Context = Context(),
                settings: Settings = Settings(), memory: dict | None = None,
                response: str | None = None) -> Screen:
    """Evaluate one serialized tick, optionally carrying a simulated button tap.

    Save the returned memory and any new plan together before another evaluation.
    slot is a local example index. No phone, account or vehicle identifier is needed.
    """
    now = _utc(at)
    if type(slot) is not int or not 1 <= slot <= 999:
        raise ValueError("Expected an anonymous slot")
    vehicle = f"demo-{slot}"
    previous = {"version": 1, "engine": None, "offer": None, "sequence": 0} if memory is None else memory
    if (not isinstance(previous, dict) or previous.get("version") != 1
            or type(previous.get("sequence")) is not int or previous["sequence"] < 0
            or (memory is not None and (not isinstance(previous.get("engine"), dict)
                                        or previous["engine"].get("vehicle") != vehicle))):
        raise ValueError("Invalid or mismatched preview memory")
    rows = tuple(readings)
    decision = supervise(rows, at=now, vehicle=vehicle, context=context, settings=settings,
                         memory=previous["engine"])
    preview = decision.preview if access.enabled else None
    sequence = previous["sequence"]
    offer = previous["offer"]
    eligible = None
    if offer or (preview and preview.action):
        eligible = _eligible(rows, now, settings, context, access, decision)
    if offer:
        created = _utc(datetime.fromisoformat(offer["created"]))
        if (not eligible or not timedelta() <= now - created < timedelta(minutes=5)
                or eligible[0] != offer["start"] or eligible[1] < datetime.fromisoformat(offer["source"])
                or decision.target != offer["target"] or offer["code"] in settings.muted):
            offer = None

    reply = None
    plan = None
    if response is not None:
        reply = "refused"
        if offer and response == offer["button"]:
            # Delegate the final expiry, location and mode checks to the existing supervisor.
            original = Preview(vehicle, created, (), offer["action"])
            plan = simulate_trip_action(replace(decision, preview=original), original.action,
                                        at=now, vehicle=vehicle, context=context)
            reply, offer = "simulated", None

    payload, codes = None, ()
    if preview:
        # A new grouped preview replaces the previous banner and its button.
        offer = None
        codes = tuple(item.code for item in preview.events)
        if eligible and preview.action and plan is None:
            sequence += 1
            offer = {"action": preview.action, "created": now.isoformat(),
                     "button": f"{preview.action}_{sequence}", "start": eligible[0],
                     "source": eligible[1].isoformat(), "target": decision.target,
                     "code": "target" if "target" in codes else "prealert"}
        payload = _display(preview, access, offer)
    saved = {"version": 1, "engine": decision.memory, "sequence": sequence, "offer": offer}
    return Screen(payload, codes, saved, reply, plan)
