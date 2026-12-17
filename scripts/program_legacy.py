"""Keep native routines until a light has an explicit programme.

Run offline on private JSON via stdin with keys config, kind and lights.
The helper's selected item never determines ownership, only its options do.
"""
import json
import re
import sys
from copy import deepcopy


REGISTER = "input_select.home_plan_programmes"
READ = f"""{{% set rows = state_attr('{REGISTER}', 'options') %}}
{{% set ready = has_value('{REGISTER}') and rows is sequence
     and rows is not mapping and rows is not string and rows | count > 0 %}}
"""
FILTER = READ + """{% set kept = namespace(ids=[]) %}
{% if ready %}
  {% for lamp in targets %}
    {% if ('L|' ~ lamp ~ '|1') not in rows and ('L|' ~ lamp ~ '|0') not in rows %}
      {% set kept.ids = kept.ids + [lamp] %}
    {% endif %}
  {% endfor %}
{% endif %}
{{ kept.ids }}"""


def _inherited(lights):
    free = [f"'L|{lamp}|{active}' not in rows" for lamp in sorted(lights) for active in (0, 1)]
    return {"condition": "template",
            "value_template": READ + "{{ ready and " + " and ".join(free) + " }}"}


def _prepend(items, *steps):
    if items[:len(steps)] != list(steps):
        items[:0] = deepcopy(list(steps))


def _check(predicate):
    if not predicate:
        raise ValueError("Unexpected native lighting configuration or targets")


def _lights(values):
    _check(isinstance(values, list) and values and
           all(isinstance(v, str) and v != "light.all" and re.fullmatch(r"light\.[a-z0-9_]+", v)
               for v in values)
           and len(set(values)) == len(values))
    return set(values)


def _actions(obj):
    if isinstance(obj, dict):
        if "action" in obj or "service" in obj:
            yield obj.get("action", obj.get("service"))
        for value in obj.values():
            yield from _actions(value)
    if isinstance(obj, list):
        for value in obj:
            yield from _actions(value)


def _filter_route(route, desired, together=None):
    """Recheck the still pending list before each send, including retries."""
    initial, select, retry, _ = route["sequence"]
    lights = _lights(initial["variables"]["targets"])
    loop = retry["repeat"]
    opposite = "on" if desired == "off" else "off"
    pending = "{{ targets | select('is_state', '" + opposite + "') | list }}"
    _check(select["variables"]["targets"] == pending and
           loop["sequence"][-1]["variables"]["targets"] == pending)
    _check(loop["while"] and list(_actions(route)) == ["light.turn_" + desired])
    # An empty HA target should never be submitted to a service. A takeover
    # during a wait exits cleanly, without reporting the new owner as lost.
    skip = ["{{ targets | count == 0 }}"]
    if together:
        skip.append({"condition": "not", "conditions": [_inherited(together)]})
    _prepend(loop["sequence"], {"variables": {"targets": FILTER}}, {
        "if": [{"condition": "or", "conditions": skip}],
        "then": [{"stop": "Aucune cible encore gérée par la règle commune"}],
    })
    send = loop["sequence"][2]
    _check(send["action"] == "light.turn_" + desired and
           send["target"] == {"entity_id": "{{ targets }}"})
    return lights


def _room(auto, kind, lights):
    wrapper, = auto["actions"]
    _check(set(wrapper) == {"choose"})
    first, second, third = wrapper["choose"]
    if kind == "living":
        _check(_filter_route(first, "on") == lights)
        accent = _filter_route(second, "on")
        _check(len(accent) == 1 and accent <= lights)
        _check(_filter_route(third, "off") == lights)
        return

    # The departure branch also covers independent reading lights. Only
    # remove individual overrides there. Morning and scene are indivisible.
    _check(lights <= _filter_route(first, "off"))
    _check(_filter_route(second, "off", lights) == lights)
    scene = third["sequence"][0]["repeat"]
    scene_id = scene["sequence"][0]["target"]["entity_id"]
    _check(list(_actions(third)) == ["scene.turn_on"] and
           scene["sequence"][0]["action"] == "scene.turn_on" and
           scene["sequence"][0]["target"] == {"entity_id": scene_id} and
           scene_id != "scene.all" and re.fullmatch(r"scene\.[a-z0-9_]+", scene_id))
    _check(any(isinstance(c, dict) and c.get("state") == "off" and
               isinstance(c.get("entity_id"), list) and _lights(c["entity_id"]) == lights
               for c in third["conditions"]))
    allowed = _inherited(lights)
    for route in (second, third):
        _prepend(route["conditions"], allowed)
    # Stop on ownership change even mid-retry, before any new send or
    # failure notification. The original departure condition stays intact.
    _prepend(scene["while"], allowed)
    _prepend(third["sequence"][1]["if"], allowed)


def _daily(auto, lights):
    _check(len(lights) == 1)
    triggers = {item["id"]: item for item in auto["triggers"]}
    _check({"retour_prise", "vacances", "controle_extinction", "extinction",
            "annulation", "report"} <= triggers.keys())
    plug = triggers["retour_prise"]["entity_id"]
    _check(plug != "switch.all" and re.fullmatch(r"switch\.[a-z0-9_]+", plug))
    allowed = _inherited(lights)
    _prepend(auto["conditions"], allowed)
    window, = auto["actions"]
    for branch, service in (("then", "switch.turn_on"), ("else", "switch.turn_off")):
        loop = window[branch][1]["repeat"]
        _check(loop["for_each"] and list(_actions(loop)) == [service, "persistent_notification.dismiss"])
        send, = (step["then"][0] for step in loop["sequence"]
                 if step.get("then") and step["then"][0].get("action") == service)
        _check(send["target"] == {"entity_id": plug})
        _prepend(loop["sequence"], {"if": [{"condition": "not", "conditions": [allowed]}],
                                   "then": [{"stop": "Programme individuel pour la prise"}]})
    _check([a for a in _actions(auto) if not a.startswith("persistent_notification.")] ==
           ["switch.turn_on", "switch.turn_off"])


def guard(config, kind, lights):
    """Return a guarded deep copy of a known rc.7 automation, or reject drift."""
    members = _lights(lights)
    _check(kind in ("living", "bedroom", "day") and isinstance(config, dict))
    result = deepcopy(config)
    try:
        if kind == "day":
            _daily(result, members)
        else:
            _room(result, kind, members)
    except (AttributeError, IndexError, KeyError, TypeError) as error:
        raise ValueError("Incompatible automation structure") from error
    if result != config and REGISTER in json.dumps(config):
        raise ValueError("Partial or incompatible previous migration")
    return result


if __name__ == "__main__":
    print(json.dumps(guard(**json.load(sys.stdin)), ensure_ascii=False))
