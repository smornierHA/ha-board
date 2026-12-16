"""Build a seven-day occupancy/illuminance trial offline. Never contacts HA.

Usage: python3 scripts/presence_trial.py PROFILE.json
Profile keys: name (short ASCII room label), occupancy (binary_sensor),
illuminance (sensor in lx), timezone (HA zone), start (ISO timestamp with
the local UTC offset, whole seconds). The generated configuration is private.
Use a fresh name. The two helpers and the automation must be new and match
the expected IDs before enabling. The only automation target is itself.
"""

import argparse
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from native_lighting import at, route, service, state


WAIT, OFF, ON, PAUSED_OFF, PAUSED_ON, END = MODES = (
    "En attente", "Éteint simulé", "Allumé simulé",
    "Suspendu éteint", "Suspendu allumé", "Terminé",
)
CLEAR, LOW, DARK, INVALID = "Clarté", "Sous 100 lx", "Obscurité confirmée", "Mesure indisponible"
PHASES = (WAIT, CLEAR, LOW, DARK, INVALID, END)
PRESENCE, ABSENCE, DARKNESS = "00:00:20", "00:05:00", "00:01:00"


def window(start, zone):
    """Use 168 elapsed hours, including weeks with a UTC offset change."""
    if not isinstance(zone, str) or not re.fullmatch(r"[a-zA-Z0-9_+-]+(?:/[a-zA-Z0-9_+-]+)*", zone):
        raise ValueError("Invalid timezone")
    try:
        tz = ZoneInfo(zone)
    except ZoneInfoNotFoundError:
        raise ValueError("Unknown timezone") from None
    if not isinstance(start, str):
        raise ValueError("Expected an ISO timestamp")
    parsed = datetime.fromisoformat(start)
    if parsed.tzinfo is None or parsed.microsecond:
        raise ValueError("Use a local timestamp with UTC offset and whole seconds")
    begin = parsed.astimezone(tz)
    if parsed.utcoffset() != begin.utcoffset():
        raise ValueError("Timestamp must exist in the specified HA timezone")
    finish = (begin.astimezone(timezone.utc) + timedelta(days=7)).astimezone(tz)
    return begin, finish


def description(begin, finish):
    months = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split()
    if (begin.year, begin.month, begin.time()) == (finish.year, finish.month, finish.time()):
        zone = begin.tzinfo.key.split("/")[-1]
        dates = (f"du {begin.day} au {finish.day} {months[finish.month - 1]} {finish.year} "
                 f"à {begin:%H h %M}" + (f" min {begin.second} s" if begin.second else "") + f" ({zone})")
    else:
        dates = f"du {begin.isoformat()} au {finish.isoformat()}"
    return (f"Observation seule {dates}. Présence 20 s et obscurité acquise après 60 s sous 100 lx, "
            "conservée jusqu’à 150 lx. Extinction simulée après 5 min d’absence. "
            "Suspension sur mesure manquante. Aucun actionneur.")


def trial_triggers(begin, finish, presence, lux, phase):
    events = [at("borne", begin.strftime("%H:%M:%S"))]
    if begin.time() != finish.time():
        events.append(at("fin", finish.strftime("%H:%M:%S")))
    return [
        *events,
        {"trigger": "homeassistant", "event": "start", "id": "demarrage"},
        {"trigger": "occupancy.detected", "target": {"entity_id": presence},
         "options": {"for": PRESENCE}, "id": "presence"},
        {"trigger": "occupancy.cleared", "target": {"entity_id": presence},
         "options": {"for": ABSENCE}, "id": "absence"},
        {"trigger": "state", "entity_id": presence, "to": None, "id": "disponibilite"},
        # Occupancy triggers skip recovery from unknown/unavailable.
        {"trigger": "state", "entity_id": presence, "from": ["unavailable", "unknown"],
         "to": "on", "for": PRESENCE, "id": "retour_presence"},
        {"trigger": "state", "entity_id": presence, "from": ["unavailable", "unknown"],
         "to": "off", "for": ABSENCE, "id": "retour_absence"},
        {"trigger": "state", "entity_id": lux, "to": None, "id": "mesure"},
        {"trigger": "state", "entity_id": phase, "to": LOW, "for": DARKNESS, "id": "seuil"},
        {"trigger": "time_pattern", "minutes": "/5", "id": "rattrapage",
         "note": "Recalcul après rechargement et à la reprise des capteurs."},
    ]


def if_then(label, conditions, actions, otherwise=None):
    step = {"alias": label, "if": conditions, "then": actions}
    if otherwise is not None:
        step["else"] = otherwise
    return step


def negate(condition):
    return {"condition": "not", "conditions": [condition]}


def either(*conditions):
    return {"condition": "or", "conditions": list(conditions)}


def held(entity, value, duration):
    return {**state(entity, value), "for": duration}


def fired(name):
    return {"condition": "trigger", "id": name}


def compile_profile(profile):
    """Return two input_select definitions and one UI automation, without activation."""
    if not isinstance(profile, dict) or set(profile) != {
        "name", "occupancy", "illuminance", "start", "timezone"
    }:
        raise ValueError("Expected name, occupancy, illuminance, start and timezone")
    name = profile["name"]
    if (not isinstance(name, str) or len(name) > 48
            or not re.fullmatch(r"[A-Za-z][A-Za-z0-9]*(?: [A-Za-z0-9]+)*", name)):
        raise ValueError("Use a short ASCII name")
    for key, domain in (("occupancy", "binary_sensor"), ("illuminance", "sensor")):
        entity = profile[key]
        if (not isinstance(entity, str) or len(entity) > 255
                or not re.fullmatch(domain + r"\.[a-z0-9]+(?:_[a-z0-9]+)*", entity)):
            raise ValueError(f"Expected a single {domain} entity")
    presence, lux = profile["occupancy"], profile["illuminance"]
    begin, finish = window(profile["start"], profile["timezone"])
    alias = name + " essai FP2"
    slug = alias.lower().replace(" ", "_")
    observer = "automation." + slug
    mode = "input_select." + slug + "_etat"
    phase = "input_select." + slug + "_lux"
    helpers = [
        {"entity_id": mode, "config": {"name": alias + " état", "icon": "mdi:flask-outline",
                                       "options": list(MODES)}},
        {"entity_id": phase, "config": {"name": alias + " lux", "icon": "mdi:brightness-6",
                                        "options": list(PHASES)}},
    ]

    def log(message):
        body = (message + " · FP2 {{ states('" + presence + "') }} · {{ states('" + lux
                + "') }} lx · {{ states('" + phase + "') }} · {{ states('" + mode + "') }}")
        return {"action": "logbook.log", "data": {
            "name": name + " • essai FP2", "entity_id": mode, "message": body}}

    def set_mode(value):
        return service("input_select.select_option", mode, data={"option": value})

    def set_phase(value):
        return service("input_select.select_option", phase, data={"option": value})

    def below(limit):
        return {"condition": "numeric_state", "entity_id": lux, "below": limit}

    def reached(stamp):
        return "{{ now() >= as_datetime('" + stamp.isoformat() + "') }}"

    # The first sustained low reading latches darkness. Never switch off solely
    # because the light level rose, including a rise caused by a real lamp.
    qualification = [
        route("Réarmer à 150 lx ou interrompre la qualification dès 100 lx", [
            negate(state(phase, CLEAR)), negate(below(100)),
            either(negate(below(150)), negate(state(phase, DARK))),
        ], [
            if_then("Consigner le réarmement", [state(phase, DARK)],
                    [log("Réarmement à 150 lx ou plus, aucune extinction sur la luminosité")]),
            set_phase(CLEAR),
        ]),
        route("Valider une minute consécutive sous 100 lx",
              [below(100), held(phase, LOW, DARKNESS)],
              [set_phase(DARK), log("Obscurité validée après 60 s sous 100 lx")]),
        route("Début de la plage sombre",
              [below(100), negate(state(phase, [LOW, DARK]))], [set_phase(LOW)]),
    ]
    decisions = [
        route("Allumer en simulation",
              [state(mode, OFF), state(phase, DARK), held(presence, "on", PRESENCE)],
              [set_mode(ON), log("Allumage simulé après 20 s de présence et obscurité validée")]),
        route("Éteindre en simulation", [state(mode, ON), held(presence, "off", ABSENCE)],
              [set_mode(OFF), log("Extinction simulée après 5 min d’absence")]),
        route("Tracer le refus d’allumer",
              [fired("presence"), state(mode, OFF), negate(state(phase, DARK))],
              [log("Présence sans obscurité validée, aucun allumage")]),
    ]
    missing = either(negate(state(presence, ["on", "off"])),
                     "{{ not is_number(states('" + lux + "')) }}", below(0))
    suspended = state(mode, [PAUSED_OFF, PAUSED_ON])
    actions = [
        if_then("Clore définitivement au bout de 168 h", [reached(finish)], [
            if_then("Conserver le dernier état dans le journal", [negate(state(mode, END))],
                    [log("Fin de l’observation à blanc"), set_phase(END), set_mode(END)]),
            service("automation.turn_off", observer, data={"stop_actions": False}),
            {"stop": "Fin de l’essai. Aucun équipement commandé."},
        ]),
        if_then("Initialiser ou noter le point quotidien", [either(state(mode, WAIT), fired("borne"))],
                [log("{{ 'Début de l’observation à blanc' if is_state('" + mode +
                     "', 'En attente') else 'Bilan journalier' }}")]),
        if_then("Suspendre les décisions si une mesure manque", [missing], [
            if_then("Suspendre en conservant le dernier état simulé", [negate(suspended)], [
                if_then("Mémoriser l’état avant suspension", [state(mode, ON)],
                        [set_mode(PAUSED_ON)], [set_mode(PAUSED_OFF)]),
                set_phase(INVALID), log("Mesure manquante, observation suspendue"),
            ]),
            {"stop": "Aucune décision avec une mesure incertaine."},
        ]),
        if_then("Initialiser à éteint", [state(mode, WAIT)], [set_mode(OFF)]),
        if_then("Revenir à l’état précédent sans inventer de transition", [suspended], [
            if_then("Récupérer le dernier état", [state(mode, PAUSED_ON)], [set_mode(ON)], [set_mode(OFF)]),
            log("Mesures rétablies, reprise de l’observation"),
        ]),
        if_then("Requalifier l’obscurité après redémarrage", [fired("demarrage")], [set_phase(WAIT)]),
        {"alias": "Hystérésis. Tolérer les variations de lux sans redémarrer les 60 s sous 100 lx",
         "choose": qualification},
        {"alias": "Décisions purement virtuelles", "choose": decisions},
    ]
    rule = {
        "alias": alias, "description": description(begin, finish),
        "mode": "queued", "max": 20, "trace": {"stored_traces": 25},
        "triggers": trial_triggers(begin, finish, presence, lux, phase),
        "conditions": [reached(begin), state(mode, list(MODES)), state(phase, list(PHASES))],
        "actions": actions,
    }
    return {"helpers": helpers, "observer": observer, "automations": [rule]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("profile", type=Path)
    args = parser.parse_args()
    print(json.dumps(compile_profile(json.loads(args.profile.read_text(encoding="utf-8"))),
                     ensure_ascii=False, indent=2))
