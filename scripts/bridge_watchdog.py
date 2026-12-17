"""Compile an existing bounded HA bridge watchdog offline. No HA connection.

Usage: python3 scripts/bridge_watchdog.py local-profile.json
The private profile contains the current automation under "config", the keys
app, running, link, attempts, cooldown, collector and observed_at. Pass the
result to the native automation editor in place, never as a duplicate rule.
"""
import json
import re
import sys
from copy import deepcopy
from pathlib import Path


def state(entity, value, seconds=None):
    item = {"condition": "state", "entity_id": entity, "state": value}
    if seconds:
        item["for"] = {"seconds": seconds}
    return item


def build(profile):
    config = deepcopy(profile["config"])
    app = profile["app"]
    if not re.fullmatch(r"[a-z0-9_]+", app):
        raise ValueError("Invalid app slug")

    def get(key, domain):
        name = profile[key]
        if not re.fullmatch(domain + r"\.[a-z0-9_]+", name):
            raise ValueError("Invalid " + key)
        return name

    running, link = get("running", "binary_sensor"), get("link", "binary_sensor")
    count, timer = get("attempts", "counter"), get("cooldown", "timer")
    collector, stamp = get("collector", "sensor"), get("observed_at", "sensor")
    if len({running, link, count, timer, collector, stamp}) != 6:
        raise ValueError("Distinct entities required")

    # Fail closed if the source is a different automation or has already changed.
    branch, = config["actions"]
    normal, = branch["choose"]
    inc, arm, message, restart = normal["sequence"]
    if (config["mode"] != "single" or not config.get("id")
            or [c["entity_id"] for c in config["conditions"]] != [running, link, timer]
            or normal["conditions"] != [{"condition": "numeric_state",
                                         "entity_id": count, "below": 3}]
            or inc != {"action": "counter.increment", "target": {"entity_id": count}}
            or arm != {"action": "timer.start", "target": {"entity_id": timer}}
            or restart != {"action": "hassio.app_restart", "data": {"app": app}}
            or message["action"] != "persistent_notification.create"):
        raise ValueError("Expected the existing three-attempt rule")
    note = message["data"]["notification_id"]
    if not re.fullmatch(r"[a-z0-9_]+", note):
        raise ValueError("Invalid notification id")

    def notify(title, body):
        return {"action": "persistent_notification.create", "continue_on_error": True,
                "data": {"notification_id": note, "title": title, "message": body}}

    offline = ["off", "unavailable"]
    # A collector success alone may be stale. Require a recent timestamp from
    # a different reader, strictly newer than the bridge outage and last boot.
    fresh = """{% set at = as_timestamp(states('STAMP'), none) %}
{{ at is not none and 0 <= as_timestamp(now()) - at < 360
   and at > as_timestamp(states['LINK'].last_changed, 0)
   and at > as_timestamp(states['RUNNING'].last_changed, 0) }}"""
    fresh = fresh.replace("STAMP", stamp).replace("LINK", link).replace("RUNNING", running)
    healthy_source = [state(collector, "ok"), {"condition": "template", "value_template": fresh}]
    guards = [state(running, "on", 300), state(link, offline, 120), state(timer, "idle")]
    # Triggering 'Run actions' skips HA's top-level conditions. Keep the guard
    # in the sequence too, and require a real trigger before restarting.
    routes = [
        {"trigger": "state", "entity_id": link, "to": offline,
         "for": {"minutes": 2}, "id": "silence"},
        {"trigger": "state", "entity_id": collector, "to": "ok",
         "for": {"seconds": 30}, "id": "lecture"},
        {"trigger": "event", "event_type": "timer.finished",
         "event_data": {"entity_id": timer}, "id": "delai"},
        {"trigger": "time_pattern", "minutes": "/5", "id": "verification"},
    ]
    trigger_guard = {"condition": "trigger", "id": [row["id"] for row in routes]}
    active_guards = [state(running, "on", 300), state(link, offline, 120), state(timer, "active")]
    normal["sequence"] = [
        arm, inc,
        notify("Tydom · communication interrompue",
               "Reprise du pont {{ states('" + count + "') }}/3. "
               "Un délai de 20 min protège la prochaine tentative."),
        *active_guards, restart,
    ]
    fallback = {
        "conditions": [state(count, "3"), *healthy_source],
        "sequence": [
            {**arm, "data": {"duration": "02:00:00"}},
            notify("Tydom · passerelle de nouveau joignable",
                   "Lecture indépendante récente. Relance du pont uniquement. "
                   "Nouvelle reprise de secours au plus tôt dans deux heures."),
            *active_guards, *healthy_source, restart,
        ],
    }
    warning = notify("Tydom · passerelle à vérifier",
                     "Trois tentatives terminées. Aucune lecture récente confirmée. "
                     "Vérifier la passerelle dans son application. Reprise surveillée au retour.")
    config.update(
        description="Surveille la télémétrie et respecte tout arrêt manuel. Trois tentatives "
                    "espacées de 20 min puis secours sur lecture indépendante récente, "
                    "au maximum une fois par deux heures. Réarmement séparé après 30 min stables.",
        triggers=routes, conditions=guards, trace={"stored_traces": 36},
        actions=[trigger_guard, *guards, {"choose": [
            normal, fallback,
            {"conditions": [state(count, "3"), {"condition": "trigger", "id": "delai"}],
             "sequence": [warning]},
        ]}],
    )
    return config


if __name__ == "__main__":
    print(json.dumps(build(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))),
                     ensure_ascii=False, indent=2))
