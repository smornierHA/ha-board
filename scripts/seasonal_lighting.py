"""Extend an existing native scheduled light, without connecting to HA.

Feed one private JSON document containing automation, sensor, script (the
three native configs), enabled, vacation_mode and vacation (entity IDs).
The result contains only the three modified configs. Keep both outside Git.
"""
import json
import re
import sys
from copy import deepcopy
from pathlib import Path


def _entity(domain, value):
    if not isinstance(value, str) or not re.fullmatch(domain + r"\.[a-z0-9_]+", value):
        raise ValueError(f"Expected a {domain} entity")
    return value


def _state(entity, value):
    return {"condition": "state", "entity_id": entity, "state": value}


def _template(text):
    return {"condition": "template", "value_template": text}


def compile_profile(profile):
    """Patch the public scheduled-light model or its native HA equivalent."""
    data = {k: deepcopy(profile[k]) for k in ("automation", "sensor", "script")}
    automation, sensor, script = data["automation"], data["sensor"], data["script"]
    enabled = _entity("input_boolean", profile["enabled"])
    mode = _entity("input_boolean", profile["vacation_mode"])
    vacation = _entity("input_datetime", profile["vacation"])
    triggers = {item["id"]: item for item in automation["triggers"]}
    expected = {"semaine", "week_end", "extinction", "report", "annulation",
                "controle_extinction", "retour_prise", "retour_reseau", "demarrage"}
    if set(triggers) != expected or len(automation["triggers"]) != len(expected):
        raise ValueError("Unexpected trigger set or already migrated")
    week, weekend, off, report = [
        _entity("input_datetime", triggers[key]["at"])
        for key in ("semaine", "week_end", "extinction", "report")
    ]
    switch = _entity("switch", triggers["retour_prise"]["entity_id"])
    if enabled == mode or len({vacation, week, weekend, off, report}) != 5:
        raise ValueError("Expected distinct helpers")

    action, = automation["actions"]
    regular, rest, extension = action["if"][0]["conditions"]
    cancel, extend = script["sequence"][0]["choose"]
    morning = extend["conditions"][-2]
    if (action["if"][0]["condition"] != "or" or morning["condition"] != "or"
            or morning["conditions"] != [regular, rest]
            or any(slot["after"] != triggers[key]["at"] or slot["before"] != off
                   or slot["weekday"] != triggers[key]["weekday"]
                   for slot, key in [(regular, "semaine"), (rest, "week_end")])
            or any(choice["sequence"][0]["target"]["entity_id"] != report
                   for choice in [cancel, extend])):
        raise ValueError("Inconsistent daily periods or exception helper")

    # Prevent an inactive clock from entering the opposite (turn-off) branch,
    # including when both clocks happen to fire at exactly the same instant.
    # An accepted extension continues to define the safety deadline in pause.
    automation["triggers"].append({"trigger": "time", "at": vacation, "id": "vacances"})
    valid = (
        f"((is_state('{mode}', 'off') and '00:00:00' <= states('{week}') < '12:00:00' "
        f"and '00:00:00' <= states('{weekend}') < '12:00:00') or "
        f"(is_state('{mode}', 'on') and '00:00:00' <= states('{vacation}') < '12:00:00')) "
        f"and '18:00:00' <= states('{off}') <= '23:29:00'"
    )
    guard = """{% set key = trigger.id | default('') if trigger is defined else '' %}
{% if key in ['extinction', 'report', 'controle_extinction', 'annulation'] %}
  {{ is_state('@enabled', 'on') or is_state('@switch', 'on') }}
{% elif is_state('@enabled', 'on') and @valid %}
  {{ (key in ['semaine', 'week_end'] and is_state('@mode', 'off'))
     or (key == 'vacances' and is_state('@mode', 'on'))
     or key in ['retour_prise', 'retour_reseau', 'demarrage'] }}
{% else %}{{ false }}{% endif %}"""
    automation["conditions"].insert(-1, _template(
        guard.replace("@enabled", enabled).replace("@switch", switch)
        .replace("@valid", valid).replace("@mode", mode)))

    # Keep the existing extension check, four attempts, acknowledgment, network
    # and three-minute watch. Pause also stops a pending ON retry.
    windows = [
        {"condition": "and", "conditions": [_state(mode, "off"), morning]},
        {"condition": "and", "conditions": [_state(mode, "on"),
         {"condition": "time", "after": vacation, "before": off}]},
    ]
    action["if"][0]["conditions"] = [*windows, extension]
    action["if"].insert(0, {"condition": "not", "conditions": [
        {"condition": "trigger", "id": ["extinction", "report", "controle_extinction", "annulation"]}
    ]})
    retry = action["then"][1]["repeat"]["sequence"]
    if retry[1]["then"][0]["action"] != "switch.turn_on":
        raise ValueError("Unexpected retry structure")
    retry.insert(0, {
        "if": [{"condition": "not", "conditions": [_state(enabled, "on")]}],
        "then": [{"stop": "Programme en pause"}],
    })
    extend["conditions"][-2] = {"condition": "or", "conditions": deepcopy(windows)}
    extend["conditions"].insert(1, _template("{{ " + valid + " }}"))
    for choice in (cancel, extend):
        choice["conditions"].insert(1, _state(enabled, "on"))

    # Reuse the countdown and its yesterday/today/tomorrow calculations as-is.
    # A single override changes all three days, including the weekend boundary.
    state = sensor["state"]
    for name, entity in (("weekday", week), ("weekend", weekend)):
        binding = "{% set " + name + " = states('" + entity + "') %}"
        if state.count(binding) != 1:
            raise ValueError("Unexpected status template")
        state = state.replace(binding, "{% set " + name + " = states('" +
                              vacation + "' if is_state('" + mode + "', 'on') else '" +
                              entity + "') %}")
    sensor["state"] = (
        "{% if is_state('" + enabled + "', 'off') %}Programme en pause\n"
        "{% elif is_state('" + enabled + "', 'on') and " + valid + " %}\n" +
        state + "\n{% else %}Horaires indisponibles{% endif %}"
    )
    return data


if __name__ == "__main__":
    print(json.dumps(compile_profile(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))),
                     indent=2, ensure_ascii=False))
