"""Use the seasonal switch's native acknowledgements for individual jobs.

The scheduler owns the clock, the dated extension, cancellation and +3 min
watch. This action only consumes a single due on/off job for this light.
"""
import json
import re
import sys
from copy import deepcopy

if __package__:
    from .program_legacy import REGISTER, guard
else:
    from program_legacy import REGISTER, guard


def _condition(test):
    return {"condition": "template", "value_template": test}


def _build(config, light):
    # Validate exactly the same switch targets as the ownership migration,
    # but copy the original loops, never the mutually exclusive legacy gate.
    guard(config, "day", [light])
    if REGISTER in json.dumps(config):
        raise ValueError("Expected the original scheduled switch configuration")
    window, = deepcopy(config["actions"])
    triggers = {item["id"]: item for item in config["triggers"]}
    tracker = triggers["retour_reseau"]["entity_id"]
    absent = {"condition": "state", "entity_id": tracker, "state": "not_home"}
    online = {"condition": "not", "conditions": [absent]}
    if (not re.fullmatch(r"device_tracker\.[a-z0-9_]+", tracker)
            or config["conditions"][0] != online):
        raise ValueError("Unexpected network presence guard")

    pick = """{% set due = jobs | selectattr('id','defined')
   | selectattr('id','eq','@lamp') | list
   if jobs is defined and jobs is sequence and jobs is not string and jobs is not mapping else [] %}
""".replace("@lamp", light)
    current = _condition("""{% set job = hp_season_job %}
{% set row = job.row.split('|') if job.row is defined and job.row is string else [] %}
{% set rows = state_attr('@store','options') %}
{{ job is mapping and job.id is defined and job.id == '@lamp'
   and job.action is defined and job.action in ['bulb','off']
   and row | length == 11 and row[0] == 'P' and row[1] == '@lamp'
   and row[8:] == ['bulb','','1']
   and has_value('@store') and rows is sequence and rows is not string and rows is not mapping
   and 'L|@lamp|1' in rows and 'L|@lamp|0' not in rows and job.row in rows }}"""
                         .replace("@store", REGISTER).replace("@lamp", light))
    window["if"] = ["{{ hp_season_job.action == 'bulb' }}"]
    for direction in ("then", "else"):
        _, retry, alert = window[direction]
        loop = retry["repeat"]
        steps = loop["sequence"]
        if direction == "then":
            # Individual ownership also replaces the old enable flag.
            pause = steps.pop(0)
            toggle, = pause["if"][0]["conditions"]
            if (pause["if"][0]["condition"] != "not" or toggle["state"] != "on"
                    or not toggle["entity_id"].startswith("input_boolean.")):
                raise ValueError("Unexpected seasonal pause condition")
        disconnected, _, wait, _ = steps
        if (loop["for_each"] != [10, 20, 30, 30] or disconnected["if"] != [absent]
                or "wait_template" not in wait or alert["if"] != [online]):
            raise ValueError("Unexpected retry or feedback policy")
        # A pause, change of row, or loss of the register during an earlier
        # wait must not dispatch another order or raise a stale incident.
        steps.insert(0, {"if": [{"condition": "not", "conditions": [current]}],
                         "then": [{"stop": "Créneau suspendu ou remplacé"}]})
        alert["if"].append(current)

    return {"if": [online, _condition(pick + "{{ due | count == 1 }}")], "then": [
        {"variables": {"hp_season_job": pick + "{{ due | first | default({}) }}"}},
        {"if": [current], "then": [window]},
    ]}


def branch(config, light):
    """Return one native HA if action. No service is invoked by this tool."""
    try:
        return _build(config, light)
    except (AttributeError, IndexError, KeyError, TypeError) as error:
        raise ValueError("Incompatible seasonal configuration") from error


if __name__ == "__main__":
    print(json.dumps(branch(**json.load(sys.stdin)), ensure_ascii=False))
