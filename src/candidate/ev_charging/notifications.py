"""Simulated iPhone notification content. No service name, destination or transport."""

from dataclasses import dataclass
from datetime import datetime, timedelta

from .pricing import _utc


SESSION_CODES = frozenset({"started", "probable", "interrupted", "prealert", "target",
                           "override", "finished", "unplugged", "offline"})


@dataclass(frozen=True)
class Alert:
    code: str
    message: str


@dataclass(frozen=True)
class Preview:
    vehicle: str
    created: datetime
    events: tuple[Alert, ...]
    action: str | None

    def payload(self) -> dict:
        """One grouped preview per vehicle and evaluation."""
        data = {"tag": f"ev-{self.vehicle}"}
        if self.action:
            data["actions"] = [{"action": self.action, "title": "Viser 100 % cette fois"}]
        return {
            "title": "Recharge · Simulation",
            "message": "\n".join(event.message for event in self.events),
            "data": data,
        }


class Outbox:
    """Bounded, serializable de-duplication, independent of the delivery channel."""

    def __init__(self, vehicle: str, now: datetime, previous: dict, cooldown: timedelta,
                 muted: frozenset[str]):
        self.vehicle, self.now = vehicle, now
        self.last = previous.get("last", {}).copy()
        self.active = previous.get("active", {})
        self.conditions = {}
        self.cooldown = cooldown
        self.muted = muted
        self.events = []
        # The caller persists one memory per vehicle. Keep several goals per
        # session so toggling 80 → 100 → 80 never repeats the first banner.
        self.scoped = {code: list(keys) for code, keys in previous.get("scoped", {}).items()}

    def join_session(self, token: str, aliases: set[str]):
        """Fold the former fragment keys into one scope, retaining every goal.

        Only the replay engine knows which fragments actually form one session.
        No time window, current location or battery percentage is a join key.
        Keep the original notification records in the audit queue unchanged.
        """
        if not aliases:
            return

        def canonical(code, key):
            if code in ("target", "prealert", "override") and key:
                start, _, goal = key.rpartition("-")
                return f"{token}-{goal}" if start in aliases else key
            return token if key in aliases else key

        for code in SESSION_CODES:
            keys = self.scoped.get(code, [])
            original = [*keys, self.last.get(code, {}).get("key")]
            for key in original:
                joined = canonical(code, key)
                if key != joined and joined not in keys:
                    # Preserve legacy scopes too, e.g. if a downgrade replays a fragment.
                    keys.append(joined)
            if keys:
                self.scoped[code] = keys[-256:]

    def seen(self, code, key):
        return key in self.scoped.get(code, ()) or self.last.get(code, {}).get("key") == key

    def add(self, code: str, message: str, *, key: str | None = None) -> bool:
        """Return False only when a new event still needs to wait for the cooldown."""
        # Conditions are latched until they clear. Events with an identity, e.g.
        # crossing a target, stay latched after a restart or a temporary outage.
        previous = self.last.get(code)
        if key is None and self.active.get(code):
            self.conditions[code] = True
            return True
        if code in SESSION_CODES and key is not None:
            keys = self.scoped.setdefault(code, [])
            if key in keys:
                return True
            keys.append(key)
            del keys[:-256]
            # Migrate the previous single-key format without re-announcing.
            if previous and previous["key"] == key:
                return True
        elif previous:
            if key is not None and previous["key"] == key:
                return True
            elapsed = self.now - _utc(datetime.fromisoformat(previous["time"]))
            if elapsed < self.cooldown:
                return False
        if key is None:
            self.conditions[code] = True
        self.last[code] = {"time": self.now.isoformat(), "key": key}
        if code not in self.muted:
            self.events.append(Alert(code, message))
        return True

    def preview(self, *, allow_trip: bool) -> Preview | None:
        if not self.events:
            return None
        action = None
        if allow_trip and any(e.code in ("prealert", "target") for e in self.events):
            action = f"EV_SIM_TRIP_{self.vehicle}_{int(self.now.timestamp())}"
        return Preview(self.vehicle, self.now, tuple(self.events), action)
