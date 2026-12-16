"""Walk the emitted HA actions offline with synthetic times and measurements."""

import json
import math
import sys
import unittest
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path
from zoneinfo import ZoneInfo

from jinja2 import StrictUndefined
from jinja2.nativetypes import NativeEnvironment


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from presence_trial import compile_profile  # noqa: E402


PROFILE = {
    "name": "Atelier test",
    "occupancy": "binary_sensor.demo_attendance",
    "illuminance": "sensor.demo_brightness",
    "timezone": "Europe/Paris",
    "start": "2032-05-04T11:11:00+02:00",
}
P, L = PROFILE["occupancy"], PROFILE["illuminance"]
WEEK = 7 * 86400


def finite(value):
    try:
        return math.isfinite(float(value))
    except (TypeError, ValueError):
        return False


def walk(obj):
    if isinstance(obj, dict):
        yield obj
        for child in obj.values():
            yield from walk(child)
    elif isinstance(obj, list):
        for child in obj:
            yield from walk(child)


class ObserverTests(unittest.TestCase):
    def setUp(self):
        self.load_profile(PROFILE)

    def load_profile(self, profile):
        compiled = compile_profile(profile)
        self.observer = compiled["observer"]
        self.rule, = compiled["automations"]
        self.options = {h["entity_id"]: h["config"]["options"] for h in compiled["helpers"]}
        self.mode, self.phase = self.options
        self.data = {entity: options[0] for entity, options in self.options.items()}
        self.data.update({P: "off", L: "220"})
        self.since = dict.fromkeys(self.data, 0)
        self.start = datetime.fromisoformat(profile["start"]).astimezone(timezone.utc)
        self.tz = ZoneInfo(profile["timezone"])
        self.logs = []
        self.disabled = False
        env = NativeEnvironment(undefined=StrictUndefined)
        env.globals.update(states=self.data.get, is_number=finite, as_datetime=datetime.fromisoformat,
                           is_state=lambda e, value: self.data[e] == value,
                           now=lambda: (self.start + timedelta(seconds=self.clock)).astimezone(self.tz))
        self.template = lru_cache(maxsize=32)(env.from_string)

    def change(self, key, value):
        if self.data[key] != value:
            self.data[key] = value
            self.since[key] = self.clock

    def matches(self, condition):
        if isinstance(condition, str):
            result = self.template(condition).render()
            self.assertIsInstance(result, bool)
            return result
        kind = condition["condition"]
        if kind == "trigger":
            return self.trigger_id == condition["id"]
        if kind in ("not", "or"):
            result = any(map(self.matches, condition["conditions"]))
            return result if kind == "or" else not result
        key = condition["entity_id"]
        actual = self.data[key]
        if kind == "numeric_state":
            return finite(actual) and float(actual) < condition["below"]
        self.assertEqual(kind, "state")
        values = condition["state"]
        hours, minutes, seconds = map(int, condition.get("for", "00:00:00").split(":"))
        held = self.clock - self.since[key]
        return (actual in (values if isinstance(values, list) else [values])
                and held >= 3600 * hours + 60 * minutes + seconds)

    def run_steps(self, steps):
        for step in steps:
            if "stop" in step:
                return False
            if "if" in step:
                branch = "then" if all(map(self.matches, step["if"])) else "else"
                if not self.run_steps(step.get(branch, [])):
                    return False
            elif "choose" in step:
                for choice in step["choose"]:
                    if all(map(self.matches, choice["conditions"])):
                        if not self.run_steps(choice["sequence"]):
                            return False
                        break
            elif step["action"] == "input_select.select_option":
                entity = step["target"]["entity_id"]
                value = step["data"]["option"]
                self.assertIn(value, self.options[entity])
                self.change(entity, value)
            elif step["action"] == "logbook.log":
                self.assertEqual(step["data"]["entity_id"], self.mode)
                self.logs.append(self.template(step["data"]["message"]).render())
            else:
                self.assertEqual(step["action"], "automation.turn_off")
                self.assertEqual(step["target"], {"entity_id": self.observer})
                self.assertGreaterEqual(self.clock, WEEK)
                self.disabled = True
        return True

    def tick(self, elapsed, fp=None, lx=None, event="mesure"):
        """Supply a trigger, without an HA scheduler, real clock or service bus."""
        self.clock, self.trigger_id = elapsed, event
        if fp is not None:
            self.change(P, fp)
        if lx is not None:
            self.change(L, str(lx))
        if not self.disabled and all(map(self.matches, self.rule["conditions"])):
            self.run_steps(self.rule["actions"])
        return self.data[self.mode], self.data[self.phase]

    def test_scoped_actions_and_queued_triggers(self):
        self.assertEqual(self.rule["mode"], "queued")
        triggers = {t["id"]: t for t in self.rule["triggers"]}
        self.assertEqual(len(triggers), len(self.rule["triggers"]))
        for key, event, duration in (("presence", "occupancy.detected", "00:00:20"),
                                     ("absence", "occupancy.cleared", "00:05:00")):
            self.assertEqual(triggers[key]["trigger"], event)
            self.assertEqual(triggers[key]["target"], {"entity_id": P})
            self.assertEqual(triggers[key]["options"]["for"], duration)
            self.assertEqual(triggers["retour_" + key]["for"], duration)
        self.assertEqual(triggers["seuil"]["for"], "00:01:00")
        self.assertEqual(triggers["borne"]["at"], "11:11:00")
        # Also inspect paths that no test below happens to traverse.
        for node in walk(self.rule["actions"]):
            self.assertTrue({"service", "scene", "device_id", "event"}.isdisjoint(node))
            if "action" in node:
                kind = node["action"]
                self.assertIn(kind, {"input_select.select_option", "logbook.log", "automation.turn_off"})
                if kind == "automation.turn_off":
                    self.assertEqual(node["target"], {"entity_id": self.observer})
                elif kind == "input_select.select_option":
                    self.assertIn(node["target"]["entity_id"], self.options)
        self.assertNotIn("light.", json.dumps(self.rule))

    def test_continuous_low_light_and_reset_boundary(self):
        self.assertEqual(self.tick(0, "on", 99), ("Éteint simulé", "Sous 100 lx"))
        self.tick(45, lx=13)
        self.assertEqual(self.tick(59, lx=100), ("Éteint simulé", "Clarté"))
        self.tick(60, lx=0)
        self.tick(99, lx=80)
        self.assertEqual(self.tick(119, lx=60)[0], "Éteint simulé")
        self.assertEqual(self.tick(120, event="seuil"), ("Allumé simulé", "Obscurité confirmée"))
        self.assertEqual(self.tick(121, lx=149)[1], "Obscurité confirmée")
        self.assertEqual(self.tick(122, lx=150), ("Allumé simulé", "Clarté"))
        self.tick(180, lx=16)
        self.tick(240, event="seuil")
        self.assertEqual(sum(m.startswith("Allumage simulé") for m in self.logs), 1)

    def test_short_presence_and_absence_reentry(self):
        self.tick(0, "off", 2)
        self.tick(60, event="seuil")
        self.tick(70, "on")
        self.tick(89, "off")
        self.assertEqual(self.tick(180, "on")[0], "Éteint simulé")
        self.assertEqual(self.tick(199, event="presence")[0], "Éteint simulé")
        self.assertEqual(self.tick(200, event="presence")[0], "Allumé simulé")
        self.tick(201, "off")
        self.tick(500, "on")
        self.assertEqual(self.tick(501, "off", event="absence")[0], "Allumé simulé")
        self.assertEqual(self.tick(800)[0], "Allumé simulé")
        self.assertEqual(self.tick(801, event="absence")[0], "Éteint simulé")

    def test_observation_pauses_and_requalifies(self):
        self.tick(0, "on", 0)
        for t, invalid in enumerate(("unknown", "unavailable", "nan", -1, "abc"), 40):
            self.assertEqual(self.tick(t, lx=invalid), ("Suspendu éteint", "Mesure indisponible"))
        self.tick(62, lx=20)
        self.assertEqual(self.tick(121)[0], "Éteint simulé")
        self.assertEqual(self.tick(122)[0], "Allumé simulé")
        self.assertEqual(self.tick(130, "unknown")[0], "Suspendu allumé")
        self.assertEqual(self.tick(600, "unavailable")[0], "Suspendu allumé")
        self.assertEqual(self.tick(601, "off")[0], "Allumé simulé")
        self.assertEqual(self.tick(901, event="retour_absence")[0], "Éteint simulé")
        self.assertEqual(sum(m.startswith("Allumage simulé") for m in self.logs), 1)

    def test_restart_cannot_credit_unobserved_darkness(self):
        self.tick(0, "on", 12)
        self.tick(58, event="demarrage")
        self.assertEqual(self.tick(60, event="seuil")[0], "Éteint simulé")
        self.assertEqual(self.tick(118, event="rattrapage")[0], "Allumé simulé")

    def test_exact_week_and_catchup(self):
        self.assertEqual(self.tick(-1, "off", 44), ("En attente", "En attente"))
        self.assertFalse(self.logs)
        self.tick(0, event="borne")
        self.assertIn("Début", self.logs[0])
        self.tick(60, event="seuil")
        self.tick(86400, event="borne")
        self.assertIn("Bilan journalier", self.logs[-1])
        self.assertFalse(self.disabled)
        self.tick(WEEK - 1, "unknown")
        self.assertEqual(self.tick(WEEK, event="borne"), ("Terminé", "Terminé"))
        self.assertTrue(self.disabled)
        self.load_profile(PROFILE)
        self.assertEqual(self.tick(WEEK + 120, event="demarrage"), ("Terminé", "Terminé"))
        self.assertTrue(self.disabled)

    def test_elapsed_week_crosses_clock_change(self):
        self.load_profile(dict(PROFILE, start="2032-03-26T14:18:00+01:00"))
        clocks = [t["at"] for t in self.rule["triggers"] if t["trigger"] == "time"]
        self.assertEqual(clocks, ["14:18:00", "15:18:00"])
        self.tick(WEEK - 3600, event="borne")
        self.assertFalse(self.disabled)
        self.assertEqual(self.tick(WEEK, event="fin"), ("Terminé", "Terminé"))

    def test_reject_untrusted_or_ambiguous_inputs(self):
        for invalid in (
            {"name": "{{ states }}"}, {"name": "Test  two"}, {"name": ""},
            {"occupancy": "light.demo"}, {"illuminance": "sensor.demo', 'x"},
            {"occupancy": "binary_sensor.demo, binary_sensor.demo2"},
            {"illuminance": None}, {"target": "switch.demo"}, {"timezone": "../bad"},
            {"start": "2032-01-01"}, {"start": "2032-03-28T02:25:00+01:00"},
            {"start": "2032-05-04T11:11:00.123+02:00"},
        ):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                compile_profile(dict(PROFILE, **invalid))


if __name__ == "__main__":
    unittest.main()
