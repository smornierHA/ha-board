"""Compile shared UI helpers and native lighting rules. No network or service calls."""
import json
import re
import sys
from pathlib import Path

from native_lighting import at, compile_profile, state


PERIODS = {"weekday": "semaine", "weekend": "week end", "vacation": "vacances"}


def controls(p):
    """Values are for one-time setup only. HA restores subsequent operator choices."""
    helpers = []
    prefix = p.get("prefix", "eclairage")
    if not isinstance(prefix, str) or not re.fullmatch(r"[a-z][a-z0-9]*(?:_[a-z0-9]+)*", prefix):
        raise ValueError("Invalid helper prefix")
    if not isinstance(p["offset"], int) or isinstance(p["offset"], bool) or not 0 <= p["offset"] < 60:
        raise ValueError("Invalid anchor offset")
    for key in ("regular_bed", "rest_bed"):
        if not re.fullmatch(r"(?:1[89]|2[0-3]):[0-5][0-9]", p[key]):
            raise ValueError("Bedtime must be between 18:00 and 23:59")

    def entity(domain, label):
        return f"{domain}.{prefix}_" + label.replace(" ", "_")

    def helper(domain, label, value, **fields):
        name = (prefix.replace("_", " ") + " " + label).capitalize()
        eid = entity(domain, label)
        helpers.append({"entity_id": eid, "config": {"name": name, **fields}, "value": value})
        return eid

    def clock(label, value):
        if not re.fullmatch(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]", value):
            raise ValueError("Expected a time of day in HH:MM")
        return helper("input_datetime", label, value + ":00", has_date=False, has_time=True)

    def toggle(label):
        return helper("input_boolean", label, "on")

    def offset(label):
        return helper("input_number", label, p["offset"], min=0, max=90, step=1,
                      mode="box", unit_of_measurement="min")

    bedroom, living = {}, {}
    for key, period in PERIODS.items():
        weekday = key == "weekday"
        bedroom[key] = {
            "wake": clock("chambre lever " + period, p["early" if weekday else "late"]),
            "end": clock("chambre fin " + period, p["school_end" if weekday else "home_end"]),
            "bed": clock("chambre coucher " + period, p["regular_bed" if weekday else "rest_bed"]),
        }
        living[key] = {
            "start": clock("sejour debut " + period, p["work_on" if weekday else "rest_on"]),
            "end": clock("sejour fin " + period, p["work_off" if weekday else "rest_off"]),
        }
    bedroom.update(enabled=toggle("chambre veilleuse"), offset=offset("chambre decalage"),
                   dusk=entity("sensor", "chambre soir"))
    living.update(morning_enabled=toggle("sejour matin"), evening_enabled=toggle("sejour soiree"),
                  offset=offset("sejour decalage"), stop=clock("sejour extinction", "00:00"),
                  dusk=entity("sensor", "sejour soir"))
    return helpers, {"bedroom": bedroom, "living": living}


def time_map(settings, kind):
    return repr({day: settings[day][kind] for day in PERIODS})


# The timetable is based on the day of use. Bedtime uses tomorrow's school
# calendar, whereas a manual home holiday only alters the morning routines.
SCHOOL = """
{% set known = ['@schoolday@','@breaks@','@holiday@'] | select('has_value') | list | count == 3 %}
{% set day = 'vacation' if is_state('@breaks@','on') or is_state('@holiday@','on') else
   ('weekday' if is_state('@schoolday@','on') else 'weekend') %}
"""
FOLLOWING = """
{% set known = states('@tomorrow@') in ['on','off'] and states('@tomorrow_breaks@') in ['on','off'] %}
{% set day = 'vacation' if is_state('@tomorrow_breaks@','on') else
   ('weekday' if is_state('@tomorrow@','on') else 'weekend') %}
"""
LIVING = """
{% set known = ['@weekend@','@public_day@','@leave@'] | select('has_value') | list | count == 3 %}
{% set day = 'vacation' if is_state('@leave@','on') and state_attr('@leave@','location') == '@location@'
   else ('weekend' if is_state('@weekend@','on') or is_state('@public_day@','on') else 'weekday') %}
"""
MORNING = """
{% set starts = @starts@ %}
{% set ends = @ends@ %}
{% set start = states(starts[day]) %}
{% set end = states(ends[day]) %}
{% set valid_end = known and '00:01' <= end < '11:00' %}
"""
# A broken start must never invalidate a valid safety cutoff.
START = "{{ today_at(start).isoformat() if valid_end and '00:01' <= start < end else none }}"
END = "{{ today_at(end).isoformat() if valid_end else none }}"
BED = """
{% set beds = @beds@ %}
{% set bed = states(beds[day]) %}
{{ today_at(bed).isoformat() if known and '18:00' <= bed < '24:00' else none }}
"""

# Restore the underlying sunset from the original solar reference (which
# already holds a fixed offset). A reference for yesterday cannot start a
# scene today. Before the daily refresh, use today's forecast when available.
DUSK = """
{% set delta = states('@delta@') | int(-1) %}
{% set anchor = as_timestamp(states('@solar@'), none) %}
{% set setting = as_timestamp(states('@sun@'), none) %}
{% set midnight = today_at('00:00') %}
{% set start = midnight.timestamp() %}
{% set end = (midnight + timedelta(days=1)).timestamp() %}
{% set base = anchor - @offset@ * 60 if anchor != none and start <= anchor < end else setting %}
{% if 0 <= delta <= 90 and base != none and start <= base < end and base + delta * 60 < end %}
{{ as_local(as_datetime(base + delta * 60)).isoformat() }}
{% else %}{{ none }}{% endif %}
"""

# Night guard for both an actual sunset and a later arrival. Always compare
# against an absolute timestamp belonging to today, including during retries.
DUE = """
{% set due = as_timestamp(states('@dusk@'), none) %}
{{ due != none and today_at('00:00').timestamp() <= due <= now().timestamp() }}
"""
STOP = """
{% set stop = states('@stop@') %}
{% set custom = '21:00:00' <= stop <= '23:59:00' and stop[5:] == ':00' %}
"""
WINDOW = STOP + """
{% set finish = today_at('00:00') + timedelta(days=1) if stop == '00:00:00'
   else (today_at(stop) if custom else none) %}
"""

COMMON = """
{% set midnight = today_at('00:00') %}
{% set tomorrow = midnight + timedelta(days=1) %}
{% set evening = as_timestamp(states('@dusk@'), none) %}
{% set runs = [] %}
"""
SHARED_LINE = """
{% set start = as_timestamp(states('@opened@'), none) %}
{% set end = as_timestamp(states('@closed@'), none) %}
{% if is_state('@enabled@','on') and start != none and end != none
      and midnight.timestamp() <= start < end < tomorrow.timestamp() %}
{% set runs = [[as_local(as_datetime(start)).isoformat(), as_local(as_datetime(end)).isoformat()]] %}
{% endif %}
"""
ACCENT_LINE = """
{% if is_state('@evening_enabled@','on') and evening != none and finish != none
      and midnight.timestamp() <= evening < finish.timestamp() %}
{% set runs = runs + [[as_local(as_datetime(evening)).isoformat(),finish.isoformat()]] %}
{% endif %}
"""
# A group can report "off" even while its actual Hue members are unavailable.
# Unknown state is a display hint only and never authorizes switching a light.
NIGHT_LINE = """
{% set active = is_state('@selector@','@scene_name@') and is_state('@room@','on') %}
{% set uncertain = @night@ | reject('has_value') | list | count > 0 or not has_value('@room@') %}
{% set current = active or uncertain %}
{% set cutoff = as_timestamp(states('@end@'), none) %}
{% set anchor = as_timestamp(states('@solar@'), none) %}
{% set delta = states('@delta@') | int(-1) %}
{% set bed = as_timestamp(states('@bed@'), none) %}
{% if is_state('@enabled@','on') %}
{% if current and cutoff != none and anchor != none and 0 <= delta <= 90
      and (midnight - timedelta(days=1)).timestamp() <= anchor < midnight.timestamp()
      and now().timestamp() < cutoff < tomorrow.timestamp() %}
{% set previous = anchor + (delta - @offset@) * 60 %}
{% set runs = [[as_local(as_datetime(previous)).isoformat(),as_local(as_datetime(cutoff)).isoformat()]] %}
{% endif %}
{% set ends = @ends@ %}
{% set next_end = states(ends['vacation' if is_state('@holiday@','on') else day]) %}
{% if known and has_value('@holiday@') and '00:01' <= next_end < '11:00'
      and evening != none and bed != none and midnight.timestamp() <= evening < bed < tomorrow.timestamp()
      and (evening > now().timestamp() or current or (now().timestamp() < bed and not is_state('@person@','home'))) %}
{% set runs = runs + [[as_local(as_datetime(evening)).isoformat(),(today_at(next_end) + timedelta(days=1)).isoformat()]] %}
{% endif %}
{% endif %}
"""
EMIT = "{{ runs | to_json }}"


def compile_shared(p):
    """Emit new helpers, ten templates and the four existing automation identities."""
    helpers, settings = controls(p)
    bedroom, living = settings["bedroom"], settings["living"]

    def render(source, **values):
        tokens = {**p, **values}
        return re.sub(r"@(\w+)@", lambda match: str(tokens[match[1]]), source.strip())

    # Activation/clock changes do not fire actions. Only actual time triggers
    # and confirmed presence transitions can reach a physical device.
    timing = {
        "night_event": at("evening", bedroom["dusk"]),
        "night_guards": [state(bedroom["enabled"], "on")],
        "after_dusk": render(DUE, dusk=bedroom["dusk"]),
        "morning_guards": [state(living["morning_enabled"], "on")],
        "accent_event": at("evening", living["dusk"]),
        "accent_guards": [
            state(living["evening_enabled"], "on"),
            render(DUE, dusk=living["dusk"]),
            render(WINDOW + "{{ finish != none and now() < finish }}", stop=living["stop"]),
        ],
        "stop": living["stop"],
    }
    result = compile_profile(p, timing=timing)
    result.update(helpers=helpers, settings=settings)
    sensors = result["sensors"]
    existing = set(sensors) | {p["solar"]} | {h["entity_id"] for h in helpers}
    if len(existing) != 8 + 1 + len(helpers):
        raise ValueError("Duplicate schedule entity")
    for section in (bedroom, living):
        entity = section["dusk"]
        if entity in sensors:
            raise ValueError("Duplicate solar sensor")
        sensors[entity] = {
            "name": entity.split(".")[1].replace("_", " ").capitalize(),
            "device_class": "timestamp",
            "state": render(DUSK, delta=section["offset"]),
        }

    for room, role, rule, start, end in (
            (bedroom, "wake", SCHOOL, "wake", "end"),
            (living, "start", LIVING, "opened", "closed")):
        body = render(rule + MORNING, starts=time_map(room, role), ends=time_map(room, "end"))
        sensors[p[start]]["state"] = body + "\n" + START
        sensors[p[end]]["state"] = body + "\n" + END
    sensors[p["bed"]]["state"] = render(FOLLOWING + BED, beds=time_map(bedroom, "bed"))
    sensors[p["nightline"]]["state"] = render(
        FOLLOWING + COMMON + NIGHT_LINE + EMIT,
        enabled=bedroom["enabled"], delta=bedroom["offset"], dusk=bedroom["dusk"],
        ends=time_map(bedroom, "end"))
    for name, extra in (("morningline", ""), ("bothline", WINDOW + ACCENT_LINE)):
        sensors[p[name]]["state"] = render(
            COMMON + SHARED_LINE + extra + EMIT,
            enabled=living["morning_enabled"], evening_enabled=living["evening_enabled"],
            stop=living["stop"], dusk=living["dusk"])

    _, _, private, shared = result["automations"]
    private["conditions"].append({"condition": "template", "value_template": """
{{ trigger is defined and (
     (trigger.platform == 'time' and trigger.id in ['day','evening'])
     or (trigger.platform == 'state' and trigger.id in ['away','return']
         and trigger.from_state is defined and trigger.from_state is not none
         and trigger.to_state is defined and trigger.to_state is not none
         and trigger.from_state.state not in ['unknown','unavailable','']
         and trigger.to_state.state not in ['unknown','unavailable',''])) }}""".strip()})
    # If the helper reads 00:00, both HA time listeners may fire. Only the
    # fixed clock is then accepted. Missing or invalid values follow that
    # same safety path, never a daytime shutoff or an unplanned start.
    shared["conditions"] = [{"condition": "template", "value_template": render(STOP + """
{{ trigger is defined and trigger.platform == 'time'
   and (trigger.id in ['open','close','evening']
        or (trigger.id == 'custom_stop' and custom and now().hour >= 21)
        or (trigger.id == 'midnight' and not custom)) }}""", stop=living["stop"])}]
    return result


if __name__ == "__main__":
    profile = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    print(json.dumps(compile_shared(profile), indent=2, ensure_ascii=False))
