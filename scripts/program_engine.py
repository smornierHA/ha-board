"""Offline generator for native, minute-precision lighting schedules.

Pass the private installation profile on stdin. The returned data is private.
The native automations only accept a list of light and scene identities fixed
at install time. Selecting an option, saving or rendering never fires a lamp.
"""
import json
import re
import sys
from copy import deepcopy

from program_dispatch import actions
from program_legacy import guard, REGISTER
from program_season import branch

CYCLE = "input_text.home_plan_cycle"
HEADER = "Home Plan v1"

# The recorder state is short enough for input_text. Retain yesterday's
# profile across midnight, and today's anchors after sun.sun advances.
CLOCK = """
{% set stamp = now() %}
{% set today = stamp.date() | string %}
{% set yesterday = (stamp.date() - timedelta(days=1)) | string %}
{% set old = states('input_text.home_plan_cycle') %}
{% set cached = old[3:] | from_json([]) if old.startswith('v1:') else [] %}
{% set history = cached if cached is sequence and cached is not string
    and cached is not mapping and cached | count <= 2 else [] %}
{% set ns = namespace(rise=-1, setting=-1, prev=[]) %}
{% for d in history if d is sequence and d is not string and d is not mapping
     and d | count == 6 and d[0] in [today,yesterday]
     and d[1:] | select('integer') | list | count == 5
     and -1 <= d[1] < 1440 and -1 <= d[2] < 1440
     and -1 <= d[3] <= 2 and -1 <= d[4] <= 2 and -1 <= d[5] <= 2 %}
  {% if d[0] == today %}{% set ns.rise=d[1] %}{% set ns.setting=d[2] %}
  {% elif d[0] == yesterday %}{% set ns.prev=[d] %}{% endif %}
{% endfor %}
{% for k in ['next_rising','next_setting'] %}
  {% set raw = as_datetime(state_attr('sun.sun',k), none) %}
  {% if raw is not none and as_local(raw).date() == stamp.date() %}
    {% set local = as_local(raw) %}
    {% if k == 'next_rising' %}{% set ns.rise = local.hour*60 + local.minute %}
    {% else %}{% set ns.setting = local.hour*60 + local.minute %}{% endif %}
  {% endif %}
{% endfor %}
{% set home = -1 if [@weekend@,@public@,@leave@] | reject('has_value') | list | count
    else 2 if is_state(@leave@,'on') and state_attr(@leave@,'location') == @location@
    else 1 if is_state(@weekend@,'on') or is_state(@public@,'on') else 0 %}
{% set school = -1 if [@schoolday@,@breaks@,@holiday@] | reject('has_value') | list | count
    else 2 if is_state(@breaks@,'on') or is_state(@holiday@,'on')
    else 0 if is_state(@schoolday@,'on') else 1 %}
{% set day = -1 if not has_value(@vacation_mode@) else 2 if is_state(@vacation_mode@,'on')
    else 1 if stamp.weekday()>=5 else 0 %}
{{ [[today,ns.rise,ns.setting,home,school,day]] + ns.prev }}
""".strip()

# A row belongs to its start day. End times across midnight use the next
# day's solar event. Ends are exclusive. An adjacent start wins over a stop.
DUE = """
{% set ns = namespace(begin=[],finish=[],active=[],seen=[],out=[]) %}
{% set t=now() %}
{% set m=t.hour*60 + t.minute %}
{% set normal=states(@stop@) %}
{% set base=today_at(normal) if normal is match('^([01][0-9]|2[0-3]):[0-5][0-9]:00$') else none %}
{% set saved=states(@extension@) %}
{% set cancel=reason == 'cancel' and trigger.from_state is defined and trigger.from_state is not none %}
{% set defer=base != none and (trigger.from_state.state if cancel else saved) ==
       (base+timedelta(minutes=30)).strftime('%Y-%m-%d %H:%M:%S') %}
{% macro at(k,v,d) -%}
  {%- set n=v|int(-9999) -%}
  {%- if k=='fixed' and 0<=n<1440 -%}{{ n }}
  {%- elif k in ['rise','set'] and -360<=n<=360 and d[1 if k=='rise' else 2]>=0 -%}
    {{- d[1 if k=='rise' else 2]+n -}}
  {%- else -%}-1{%- endif -%}
{%- endmacro %}
{% for row in rows if row is string and row.startswith('P|') %}
  {% set r=row.split('|') %}
  {% if r|length==11 and r[10]=='1' and r[1] in allowed and r[2] in ['0','1','2']
       and r[3] is match('^[0-9]{1,2}$') and r[3]==r[3]|trim and r[3]|int < 24
       and r[5] is match('^-?[0-9]{1,4}$') and r[5]==r[5]|trim
       and r[7] is match('^-?[0-9]{1,4}$') and r[7]==r[7]|trim
       and ('L|'~r[1]~'|1') in rows and ('L|'~r[1]~'|0') not in rows
       and r[8] in ['bulb','sun','temp','stars'] %}
    {% set id=r[1] %}
    {% set seasonal=id==@lamp@ %}
    {% set column=5 if seasonal else 4 if id in bedroom else 3 %}
    {% for day in cycle if day[column]==r[2]|int %}
      {% set prior=day[0]!=cycle[0][0] %}
      {% set a=at(r[4],r[5],day)|int(-1) %}
      {% set b=at(r[6],r[7],day)|int(-1) %}
      {# If today's anchor was lost, the current sun state can still prove
         the crossing happened early enough for a fixed cutoff. Never infer
         a start, replay a missed order or assume a missing crossing. #}
      {% set cutoff=false %}
      {% if not prior and reason in ['tick','cancel'] and r[6]=='fixed' and 0<=b<1440
         and r[4] in ['rise','set'] and day[1 if r[4]=='rise' else 2]==-1
         and -360<=r[5]|int<=360 and b<=m<=b+33 and has_value('sun.sun') %}
        {% set rise=r[4]=='rise' %}
        {% set upcoming=as_datetime(state_attr('sun.sun','next_rising' if rise else 'next_setting'),none) %}
        {% set changed=as_local(states['sun.sun'].last_changed) %}
        {% set cutoff=upcoming is not none and as_local(upcoming).date()==t.date()+timedelta(days=1)
           and is_state('sun.sun','above_horizon' if rise else 'below_horizon')
           and changed.date()==t.date() and changed<=t
           and changed+timedelta(minutes=r[5]|int)<today_at('00:00')+timedelta(minutes=b) %}
      {% endif %}
      {% if cutoff or (0<=a<1440 and 0<=b<1440 and a!=b) %}
        {% set next_day=b<a %}
        {% set start=a-(1440 if prior else 0) %}
        {% set end=(at(r[6],r[7],cycle[0])|int(-1) if next_day else b-1440)
                  if prior else (b+1440 if next_day else b) %}
        {% set plus=seasonal and defer and base!=none and end==base.hour*60+base.minute %}
        {% set end=end+(30 if plus and not cancel else 0) %}
        {% set run=dict(id=id,row=row,action=r[8],value=r[9]) %}
        {% set stop=dict(id=id,row=row,action='off',value='') %}
        {% if not cutoff and start<=m<end %}{% set ns.active=ns.active+[id] %}{% endif %}
        {% if reason=='tick' %}
          {% if m==start and t.fold==0 %}{% set ns.begin=ns.begin+[run] %}
          {% elif m==end and t.fold==0 %}{% set ns.finish=ns.finish+[stop] %}
          {% elif seasonal and m==end+3 and end>=0 and is_state(@plug@,'on')
             and states[@plug@].last_changed <= today_at('00:00')+timedelta(minutes=end) %}
             {% set ns.finish=ns.finish+[stop] %}
          {% endif %}
        {% elif seasonal and cancel and plus and end<=m<end+30 %}
          {% set ns.finish=ns.finish+[stop] %}
        {% elif seasonal and reason in ['boot','network','plug'] %}
          {% if start<=m<end %}{% set ns.begin=ns.begin+[run] %}
          {% elif 0<=end<=m %}{% set ns.finish=ns.finish+[stop] %}{% endif %}
        {% endif %}
      {% endif %}
    {% endfor %}
  {% endif %}
{% endfor %}
{% for job in ns.begin+ns.finish %}
  {% if job.id not in ns.seen and (job.action!='off' or job.id not in ns.active) %}
    {% set ns.seen=ns.seen+[job.id] %}
    {% set ns.out=ns.out+[job] %}
  {% endif %}
{% endfor %}
{{ ns.out }}
""".strip()


def render(template, profile):
    def insert(m):
        value = profile[m[1]]
        if not isinstance(value, str) or any(c in value for c in "{}\n\r"):
            raise ValueError("Invalid calendar binding")
        return json.dumps(value, ensure_ascii=False)
    return re.sub(r"@(\w+)@", insert, template)


def compile_program(p):
    for key, domain in (("lights", "light"), ("scenes", "scene")):
        if len(set(p[key])) != len(p[key]) or any(
                not re.fullmatch(domain+r'\.[a-z0-9_]+', e) or e.endswith('.all') for e in p[key]):
            raise ValueError("Expected distinct individual entity IDs")
    source = p["originals"]
    if not set(p["night"] + p["living"] + [p["lamp"]]) <= set(p["lights"]):
        raise ValueError("All managed lights must be allow-listed")
    seasonal = source["day"]
    triggers = {t["id"]: t for t in seasonal["triggers"]}
    if (p["plug"] != triggers["retour_prise"]["entity_id"]
            or p["extension"] != triggers["report"]["at"]
            or p["stop"] != triggers["extinction"]["at"]):
        raise ValueError("Seasonal controls changed")
    result = {k: guard(source[k], k, lights) for k, lights in [
        ("day", [p["lamp"]]), ("living", p["living"]), ("bedroom", p["night"])]}
    regular = actions()
    regular[0]["variables"]["hp_pending"] = (
        "{{ jobs | rejectattr('id','eq','" + p["lamp"] + "') | list }}")
    trigger = [{"trigger": "time_pattern", "minutes": "/1", "seconds": 0, "id": "tick"}]
    for key, name in [("demarrage", "boot"), ("retour_reseau", "network"),
                      ("retour_prise", "plug"), ("annulation", "cancel")]:
        trigger.append({**deepcopy(triggers[key]), "id": name})
    result["engine"] = {
        "alias": "Home Plan - Programmes par lumière",
        "description": "Plages individuelles. Les règles communes restent actives par défaut.",
        "mode": "parallel", "max": 5, "trace": {"stored_traces": 30},
        "triggers": trigger, "conditions": ["{{ trigger is defined and trigger.id is defined }}"],
        "actions": [
            {"variables": {"reason": "{{ trigger.id }}", "cycle": render(CLOCK, p)}},
            {"if": ["{{ has_value('input_text.home_plan_cycle') or states('input_text.home_plan_cycle')=='unknown' }}",
                    "{{ states('input_text.home_plan_cycle') != 'v1:' ~ (cycle | to_json) }}"],
             "then": [{"action": "input_text.set_value", "target": {"entity_id": CYCLE},
                       "data": {"value": "v1:{{ cycle | to_json }}"}}]},
            {"variables": {"rows": "{{ state_attr('"+REGISTER+"','options') or [] }}",
                           "allowed": p["lights"], "allowed_scenes": p["scenes"],
                           "bedroom": p["bedroom"]}},
            {"condition": "template", "value_template":
                "{{ rows | count > 0 and rows[0]=='Home Plan v1' and rows | select('match','^L[|].+[|]1$') | list | count > 0 }}"},
            {"variables": {"jobs": render(DUE, p)}},
            {"condition": "template", "value_template": "{{ jobs | count > 0 }}"},
            {"parallel": [{"sequence": regular}, {"sequence": [branch(seasonal, p["lamp"])]}]},
        ],
    }
    meta = json.dumps({"rules": p["rules"], "scenes": p["scenes"], "bedroom": p["bedroom"]}, ensure_ascii=False,
                      separators=(",", ":"))
    result["options"] = [HEADER] + ["W|"+light for light in p["lights"]] + [
        f"M|{i//200}|{meta[i:i+200]}" for i in range(0, len(meta), 200)]
    return result


if __name__ == "__main__":
    print(json.dumps(compile_program(json.load(sys.stdin)), ensure_ascii=False))
