"""Generate native HA objects from an installation profile. No API or device access."""
import json
import re
import sys
from pathlib import Path


def state(entity, value):
    return {"condition": "state", "entity_id": entity, "state": value}


def cause(*ids):
    return {"condition": "trigger", "id": list(ids)}


def at(name, clock):
    return {"trigger": "time", "at": clock, "id": name}


def route(label, conditions, actions):
    return {"alias": label, "conditions": conditions, "sequence": actions}


def service(action, entity, **options):
    return {"action": action, "target": {"entity_id": entity}, **options}


def fail(message):
    return {"stop": message, "error": True}


def change(lights, desired, guards=()):
    """Retry only the original, observed opposite states. Never switch a group."""
    other = "on" if desired == "off" else "off"
    lights = list(dict.fromkeys(lights))
    pending = "{{ targets | select('is_state', '" + other + "') | list }}"
    confirmed = "{{ targets | reject('is_state', '" + desired + "') | list | count == 0 }}"
    return [
        {"variables": {"targets": lights, "lost": []}},
        {"variables": {"targets": pending, "skipped": "{{ " + repr(lights)
                       + " | reject('has_value') | list }}"}},
        {"repeat": {
            "while": [
                "{{ repeat.index <= 3 and targets | count > 0 }}", *guards,
            ],
            "sequence": [
                service("light.turn_" + desired, "{{ targets }}", continue_on_error=True),
                {"wait_template": confirmed, "timeout": "00:00:06", "continue_on_timeout": True},
                {"variables": {"lost": "{{ lost + (targets | reject('has_value') | list) }}"}},
                {"variables": {"targets": pending}},
            ],
        }},
        {"if": ["{{ lost | count > 0 or targets | count > 0 }}"],
         "then": [fail("Retour incomplet ou condition de reprise perdue. Voir targets et lost dans la trace.")]},
    ]


def compile_profile(p, *, timing=None):
    """Optional live time sources replace only start guards and event clocks."""
    timing = timing or {}
    def template(s):
        return re.sub(r"@(\w+)@", lambda m: str(p[m[1]]), s.strip())

    def sensor(key, value, timestamp=False):
        entity = p[key]
        options = {"name": entity.split(".")[1].replace("_", " ").capitalize(),
                   "state": template(value)}
        if timestamp:
            options["device_class"] = "timestamp"
        return entity, options

    for key in ("night", "extras", "ambience"):
        if not isinstance(p[key], list):
            raise ValueError(key)
    leaves = p["night"] + p["extras"] + p["ambience"] + [p["accent"]]
    if (len(set(leaves)) != len(leaves) or not p["night"] or p["room"] in leaves or
            not all(re.fullmatch(r"light\.[a-z0-9_]+", item) for item in leaves)):
        raise ValueError("Expected distinct light entities, without the room group")
    if not 0 <= p["offset"] < 60:
        raise ValueError("Solar offset must be in minutes, under an hour")
    for value in p.values():
        for item in value if isinstance(value, list) else [value]:
            if isinstance(item, str) and any(c in item for c in "{}'\n\\@"):
                raise ValueError("Invalid literal")
    for early, late in (("early", "school_end"), ("late", "home_end"),
                        ("work_on", "work_off"), ("rest_on", "rest_off")):
        if not "00:00" < p[early] < p[late] < "11:00":
            raise ValueError("Morning intervals must finish before the solar refresh")

    school = """{% set known = ['@schoolday@','@breaks@','@holiday@'] | select('has_value') | list | count == 3 %}
{% set school = is_state('@schoolday@','on') and is_state('@breaks@','off') and is_state('@holiday@','off') %}
"""
    following = """{% set valid = states('@tomorrow@') in ['on','off'] and states('@tomorrow_breaks@') in ['on','off'] %}
{% set class_day = is_state('@tomorrow@','on') and is_state('@tomorrow_breaks@','off') %}
"""
    shared = """{% set known = ['@weekend@','@public_day@','@leave@'] | select('has_value') | list | count == 3 %}
{% set rest = is_state('@weekend@','on') or is_state('@public_day@','on') or
   (is_state('@leave@','on') and state_attr('@leave@','location') == '@location@') %}
"""
    def morning(rule, a, b, condition):
        return rule + "{{ today_at('@" + a + "@' if " + condition + " else '@" + b + "@').isoformat() if known else none }}"

    bedtime = following + """
{% set h = states('@hours@') | int(-1) %}
{% set m = states('@minutes@') | int(-1) %}
{% if valid and class_day %}{{ today_at('@regular_bed@').isoformat() }}
{% elif valid and 0 <= h < 24 and 0 <= m < 60 %}
  {{ today_at('%02d:%02d' | format(h, m)).isoformat() }}
{% else %}{{ none }}{% endif %}"""
    # Keep yesterday's actual solar reference until the morning cutoff has passed.
    solar = """{% set anchor = as_timestamp(states('@solar@'), none) %}
{% set next_set = as_timestamp(states('@sun@'), none) %}
{% set midnight = today_at('00:00') %}
{% set tomorrow = midnight + timedelta(days=1) %}
{% set day = midnight.timestamp() %}
{% set evening = anchor if anchor != none and day <= anchor < tomorrow.timestamp() else
   (next_set + @offset@ * 60 if next_set != none and day <= next_set < tomorrow.timestamp() else none) %}
"""
    lines = """{% set runs = [] %}
{% set start = as_timestamp(states('@opened@'), none) %}
{% set end = as_timestamp(states('@closed@'), none) %}
{% if start != none and end != none and day <= start < end < tomorrow.timestamp() %}
{% set runs = [[as_local(as_datetime(start)).isoformat(), as_local(as_datetime(end)).isoformat()]] %}
{% endif %}
"""
    evening = """{% if evening != none and evening < tomorrow.timestamp() %}
{% set runs = runs + [[as_local(as_datetime(evening)).isoformat(),tomorrow.isoformat()]] %}
{% endif %}
"""
    night = following + solar + """{% set runs = [] %}
{% set current = is_state('@selector@','@scene_name@') and is_state('@room@','on') %}
{% set cutoff = as_timestamp(states('@end@'), none) %}
{% set bed = as_timestamp(states('@bed@'), none) %}
{% if anchor != none and cutoff != none and (midnight - timedelta(days=1)).timestamp() <= anchor < day <= now().timestamp() < cutoff and current %}
{% set runs = [[as_local(as_datetime(anchor)).isoformat(),as_local(as_datetime(cutoff)).isoformat()]] %}
{% endif %}
{% if valid and has_value('@holiday@') and evening != none and bed != none and evening < bed
    and ((evening > now().timestamp()) or current or (now().timestamp() < bed and not is_state('@person@','home'))) %}
{% set next_end = today_at('@school_end@' if class_day and is_state('@holiday@','off') else '@home_end@') + timedelta(days=1) %}
{% set runs = runs + [[as_local(as_datetime(evening)).isoformat(),next_end.isoformat()]] %}
{% endif %}
"""
    emit = "{{ runs | to_json }}"
    sensors = dict([
        sensor("wake", morning(school, "early", "late", "school"), True),
        sensor("end", morning(school, "school_end", "home_end", "school"), True),
        sensor("bed", bedtime, True),
        sensor("opened", morning(shared, "rest_on", "work_on", "rest"), True),
        sensor("closed", morning(shared, "rest_off", "work_off", "rest"), True),
        sensor("nightline", night + emit),
        sensor("morningline", solar + lines + emit),
        sensor("bothline", solar + lines + evening + emit),
    ])
    def automation(index, triggers, actions, description):
        return {"alias": p["names"][index], "description": description,
                "mode": "restart", "trace": {"stored_traces": 20},
                "triggers": triggers, "actions": actions}

    solar_event = {"trigger": "sun", "event": "sunset", "id": "evening",
                   "offset": f"00:{p['offset']:02d}:00"}
    anchor = automation(0, [
        at("forecast", ["11:00:00", "15:00:00"]),
        {"trigger": "homeassistant", "event": "start", "id": "boot"},
        {"trigger": "sun", "event": "sunset", "id": "setting"},
    ], [
        {"variables": {"planned": template("""
{% set stamp = as_timestamp(states('@sun@'), none) %}
{% if trigger.id == 'setting' %}{{ now().timestamp() | int + @offset@ * 60 }}
{% elif stamp != none and now().hour >= 11 and as_local(as_datetime(stamp)).date() == now().date() %}
{{ stamp | int + @offset@ * 60 }}
{% else %}{{ 0 }}{% endif %}""")}},
        {"condition": "template", "value_template": template(
            "{{ planned | int(0) > 0 and ((state_attr('@solar@','timestamp') | int(0)) - planned | int(0)) | abs > 2 }}")},
        service("input_datetime.set_datetime", p["solar"], data={"timestamp": "{{ planned | int }}"}),
    ], "Conserve la date solaire locale pour les frises, y compris après minuit. Aucun ordre aux lampes.")
    home = state(p["person"], "home")
    away = template("{{ states('@person@') not in ['unknown','unavailable','home',''] }}")
    arrive = {"trigger": "state", "entity_id": p["person"], "to": "home",
              "not_from": ["unknown", "unavailable"], "id": "return"}
    leave = {"trigger": "state", "entity_id": p["person"], "from": "home",
             "not_to": ["unknown", "unavailable"], "id": "away"}
    before_bed = template("{{ now().timestamp() < as_timestamp(states('@bed@'), 0) }}")
    night_hours = template("""{% set wake_up = as_timestamp(states('@wake@'), none) %}
{% set bedtime = as_timestamp(states('@bed@'), none) %}
{{ wake_up != none and bedtime != none and (now().timestamp() < wake_up or now().timestamp() >= bedtime) }}""")
    sync = [
        {"trigger": "homeassistant", "event": "start", "id": "sync"},
        {"trigger": "state", "entity_id": [p["wake"], p["bed"]],
         "from": ["unavailable", "unknown"], "id": "sync"},
        at("sync", "11:00:00"),
    ]
    sleep = automation(1, [at("wake", p["wake"]), at("sleep", p["bed"]), arrive, *sync], [
        {"choose": [
            route("Coucher sans allumer", [home, state(p["asleep"], "off"),
                  {"condition": "or", "conditions": [cause("sleep"),
                   {"condition": "and", "conditions": [cause("return", "sync"), night_hours]}]}],
                  [service("input_boolean.turn_on", p["asleep"])]),
            route("Réinitialiser au lever", [state(p["asleep"], "on"),
                  {"condition": "or", "conditions": [cause("wake"),
                   {"condition": "and", "conditions": [cause("return", "sync"),
                    template("""{% set wake_up = as_timestamp(states('@wake@'), none) %}
{% set bed = as_timestamp(states('@bed@'), none) %}
{{ wake_up != none and bed != none and wake_up <= now().timestamp() < bed and now().hour < 16 }}""")]}]}],
                  [service("input_boolean.turn_off", p["asleep"])]),
        ]},
    ], "État de coucher et de lever. Le coucher ne rappelle aucune scène et ne change pas les lampes.")
    active = state(p["selector"], p["scene_name"])
    asleep_off = state(p["asleep"], "off")
    dark = state("sun.sun", "below_horizon")
    after_dusk = timing.get("after_dusk", {
        "condition": "sun", "after": "sunset", "after_offset": solar_event["offset"]})
    room_off = state(p["room"], "off")
    ready = [*timing.get("night_guards", ()), home, dark, after_dusk, before_bed, asleep_off, room_off,
             state(p["night"], "off")]
    ok = "{{ " + repr(p["night"]) + " | reject('is_state','on') | list | count == 0 }}"
    private = automation(2, [timing.get("night_event", solar_event), arrive, leave, at("day", p["end"])], [
        {"choose": [
            route("Départ ou absence confirmée", [away, cause("away", "day", "evening")],
                  change(p["night"] + p["extras"], "off", [away])),
            route("Fin de veilleuse si la scène est encore active", [cause("day"), home, active],
                  change(p["night"], "off", [active])),
            route("Crépuscule ou retour du soir", [cause("evening", "return"), *ready], [
                {"repeat": {
                    "while": ["{{ repeat.index <= 3 }}", *ready],
                    "sequence": [
                        service("scene.turn_on", p["scene"], continue_on_error=True),
                        {"wait_template": ok, "timeout": "00:00:06", "continue_on_timeout": True},
                        {"if": ["{{ wait.completed }}"], "then": [{"stop": "Veilleuse confirmée"}]},
                    ],
                }},
                {"if": [home, asleep_off, before_bed, {"condition": "not", "conditions": [
                    state(p["night"], "on")]}], "then": [fail("Veilleuse non confirmée ou partielle.")]},
            ]),
        ]},
    ], "Veilleuse du soir si la pièce est éteinte. Préserve les autres usages au lever. Reprises bornées et conditionnelles.")
    # Reject a newly created entity on startup, even when it first appears at home.
    for rule in (sleep, private):
        rule["conditions"] = [
            {"condition": "template", "value_template":
             "{{ trigger is defined and trigger.id is defined and (trigger.id != 'return' or "
             "(trigger.from_state is defined and trigger.from_state is not none and "
             "trigger.from_state.state not in ['unknown','unavailable','home',''])) }}"}]
    all_lights = [p["accent"], *p["ambience"]]
    morning_guards = timing.get("morning_guards", ())
    accent_guards = timing.get("accent_guards", ())
    # A configured stop is mutually exclusive with the native midnight fallback.
    stops = [at("midnight", "00:00:00")]
    if "stop" in timing:
        stops.append(at("custom_stop", timing["stop"]))
    living = automation(3, [at("open", p["opened"]), at("close", p["closed"]),
                             timing.get("accent_event", solar_event), *stops], [
        {"choose": [
            route("Ambiance du matin", [cause("open"), *morning_guards],
                  change(all_lights, "on", morning_guards)),
            route("Lampe du soir", [cause("evening"), *accent_guards],
                  change([p["accent"]], "on", accent_guards)),
            route("Fin du matin ou du soir", [cause("close", *(event["id"] for event in stops))],
                  change(all_lights, "off")),
        ]},
    ], "Une seule cible par lampe, sans groupe imbriqué. Les lampes indisponibles sont consignées dans les traces.")
    return {"sensors": sensors, "automations": [anchor, sleep, private, living]}


if __name__ == "__main__":
    profile = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    print(json.dumps(compile_profile(profile), indent=2, ensure_ascii=False))
