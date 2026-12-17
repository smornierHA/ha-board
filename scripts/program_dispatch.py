"""Native actions for due individual lighting programmes, generated offline.

The scheduler owns the allow-list of lamps and resolves the local date, time,
profile and overlaps before constructing jobs. No action or target dictionary
is interpolated from the text stored in the schedule.
"""

STORE = "input_select.home_plan_programmes"

# A shutdown is derived from the end of a programme row. Its saved action is
# the one to perform at the start, not the action to execute at the end.
CURRENT = """
{% set opts = state_attr('""" + STORE + """','options') or [] %}
{% set row = j.row.split('|') if j.row is defined and j.row is string else [] %}
{{ j is mapping and j.id is defined and j.id is string
   and j.id is match('^light[.][a-z0-9_]+$') and j.id == j.id | trim and j.id != 'light.all'
   and j.action is defined and j.value is defined
   and row | length == 11 and row[0] == 'P' and row[1] == j.id and row[10] == '1'
   and row[8] in ['bulb','sun','temp','stars']
   and (j.action == 'off' or (row[8] == j.action and row[9] == j.value | string))
   and has_value('""" + STORE + """') and opts is sequence and opts is not string and opts is not mapping
   and ('L|' ~ j.id ~ '|1') in opts and ('L|' ~ j.id ~ '|0') not in opts
   and j.row in opts }}
""".strip()

LEAF = """states(j.id) in ['on','off']
  and state_attr(j.id,'entity_id') is none and state_attr(j.id,'group_entities') is none
  and not state_attr(j.id,'assumed_state')"""

# A scene may have an unknown timestamp before its first activation. Use the
# installed, trusted allow-list plus its current area, never a free-form name.
SUPPORTED = """
{% set modes = state_attr(j.id, 'supported_color_modes') or [] %}
{% set n = j.value | int(-1) %}
{% set numeric = j.value | string is match('^[0-9]{1,5}$') and j.value | string == j.value | string | trim %}
{% set dimming = ['brightness','color_temp','hs','xy','rgb','rgbw','rgbww','white'] %}
{{ """ + LEAF + """ and (
    j.action in ['bulb','off']
    or (j.action == 'sun' and numeric and 1 <= n <= 100
        and modes | select('in',dimming) | list | count > 0)
    or (j.action == 'temp' and numeric and 'color_temp' in modes
        and 0 < (state_attr(j.id,'min_color_temp_kelvin') | int(0)) <= n
            <= (state_attr(j.id,'max_color_temp_kelvin') | int(0)))
    or (j.action == 'stars' and j.value is string
        and j.value is match('^scene[.][a-z0-9_]+$') and j.value != 'scene.all'
        and j.value == j.value | trim and j.value in allowed_scenes and states[j.value] is not none
        and not is_state(j.value,'unavailable')
        and area_id(j.id) and area_id(j.id) == area_id(j.value))
) }}
""".strip()

# HA exposes brightness as a byte. A round trip through mireds can quantise
# the observed Kelvin value. An absent measurement never confirms an order.
CONFIRMED = """((j.action == 'off' and is_state(j.id,'off')) or
   (is_state(j.id,'on') and (
     j.action == 'bulb' or
     (j.action == 'sun' and
       ((state_attr(j.id,'brightness') | int(-100)) - (j.value | int * 255 / 100)) | abs <= 1) or
     (j.action == 'temp' and
       ((state_attr(j.id,'color_temp_kelvin') | int(-100)) - j.value | int) | abs <= 25)
   )))"""

# Each round sends to all lamps before waiting. A slow lamp must not block
# the first order to another lamp due in the same minute. If a lamp has
# changed back during this wait, never reacquire it from a manual override.
SNAPSHOT = """{{ dict(j, before=states[j.id].last_changed | string) }}"""
OBSERVE = """
{% set result = namespace(pending=[], lost=[]) %}
{% for j in hp_sent %}
  {% if not (""" + LEAF + """) %}
    {% set result.lost = result.lost + [j.id] %}
  {% elif not """ + CONFIRMED + """ %}
    {% if states[j.id].last_changed | string == j.before
          or (j.action in ['sun','temp'] and is_state(j.id,'on')) %}
      {% set result.pending = result.pending + [j] %}
    {% endif %}
  {% endif %}
{% endfor %}
"""


def _send(action, **data):
    """Only these fixed service calls are reachable."""
    target = "{{ j.value }}" if action == "scene.turn_on" else "{{ j.id }}"
    return {"action": action, "target": {"entity_id": target},
            "data": data, "continue_on_error": True}


def actions():
    """Consume jobs of shape {id, action, value, row} and allowed_scenes.

    Place last in a sequence. Timeout/lost feedback is reported once, after
    the other jobs have had their opportunity. A scene is applied at most
    once across the batch; a lamp state cannot confirm an entire scene.
    """
    apply = {
        "choose": [
            {"conditions": ["{{ j.action == 'off' }}"],
             "sequence": [_send("light.turn_off")]},
            {"conditions": ["{{ j.action == 'bulb' }}"],
             "sequence": [_send("light.turn_on")]},
            {"conditions": ["{{ j.action == 'sun' }}"],
             "sequence": [_send("light.turn_on", brightness_pct="{{ j.value | int }}")]},
            {"conditions": ["{{ j.action == 'temp' }}"],
             "sequence": [_send("light.turn_on", color_temp_kelvin="{{ j.value | int }}")]},
        ]}
    dispatch = [
        {"variables": {"j": "{{ repeat.item }}"}},
        {"if": [CURRENT, SUPPORTED],
         "then": [{
             "if": ["{{ j.action == 'stars' }}"],
             "then": [{"if": ["{{ j.value not in hp_scenes }}"],
                       "then": [_send("scene.turn_on"),
                                {"variables": {"hp_scenes": "{{ hp_scenes + [j.value] }}"}}]}],
             "else": [{"if": ["{{ not " + CONFIRMED + " }}"],
                       "then": [{"variables": {"hp_snapshot": SNAPSHOT}}, apply,
                                {"variables": {"hp_sent": "{{ hp_sent + [hp_snapshot] }}"}}]}],
         }],
         "else": [{"variables": {"hp_skipped": "{{ hp_skipped + [j.id | default('invalid')] }}"}}]},
    ]
    return [
        {"variables": {"hp_pending": "{{ jobs }}", "hp_scenes": [],
                       "hp_lost": [], "hp_skipped": []}},
        {"repeat": {
            "while": ["{{ repeat.index <= 3 and hp_pending | count > 0 }}"],
            "sequence": [
                {"variables": {"hp_sent": []}},
                {"repeat": {"for_each": "{{ hp_pending }}", "sequence": dispatch}},
                {"wait_template": OBSERVE + "{{ result.pending | count == 0 }}",
                 "timeout": "00:00:06", "continue_on_timeout": True},
                {"variables": {"hp_pending": OBSERVE + "{{ result.pending }}",
                               "hp_lost": OBSERVE + "{{ hp_lost + result.lost }}"}},
            ],
        }},
        {"if": ["{{ hp_pending | count > 0 or hp_lost | count > 0 }}"],
         "then": [{"stop": "Retour incomplet. Voir hp_pending et hp_lost dans la trace.",
                   "error": True}]},
    ]
