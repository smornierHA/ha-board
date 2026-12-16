"""Replay the three scheduled-light sample configs with shared helpers."""
import sys
import unittest
from copy import deepcopy
from datetime import time, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import scheduled_light_test as base
from scripts.seasonal_lighting import compile_profile

ENABLED = "input_boolean.demo_enabled"
MODE = "input_boolean.demo_vacation"
VACATION = "input_datetime.demo_vacation"
PROFILE = {"automation": base.AUTOMATION, "sensor": base.STATUS, "script": base.SCRIPT,
           "enabled": ENABLED, "vacation_mode": MODE, "vacation": VACATION}


class SeasonalLighting(unittest.TestCase):
    def setUp(self):
        self.sim = base.TestScheduledLight()
        self.sim.setUp()
        self.states = self.sim.data
        self.states.update({ENABLED: "on", MODE: "off", VACATION: "10:00:00",
                            "automation.demo_guirlande": "on"})
        self.created = compile_profile(PROFILE)
        self.auto = self.created["automation"]
        self.sensor = self.created["sensor"]
        self.command = self.auto["actions"][0]
        self.cancel, self.extend = self.created["script"]["sequence"][0]["choose"]

    def matches(self, condition, trigger, operation, former):
        def all_of(items):
            return all(self.matches(item, trigger, operation, former) for item in items)

        kind = condition["condition"]
        if kind == "state":
            state = self.states(condition["entity_id"])
            expected = condition["state"]
            return state in expected if isinstance(expected, list) else state == expected
        if kind == "trigger":
            return trigger in condition["id"]
        if kind == "template":
            value = self.sim.render(condition["value_template"], operation=operation,
                                    trigger={"id": trigger, "from_state": {"state": former}})
            self.assertIn(value, ("True", "False"))
            return value == "True"
        if kind == "time":
            day = self.sim.now.strftime("%a").lower()
            return (day in condition.get("weekday", [day])
                    and time.fromisoformat(self.states(condition["after"])) <= self.sim.now.time()
                    < time.fromisoformat(self.states(condition["before"])))
        if kind == "or":
            return any(self.matches(item, trigger, operation, former)
                       for item in condition["conditions"])
        if kind == "and":
            return all_of(condition["conditions"])
        if kind == "not":
            return all(not self.matches(item, trigger, operation, former)
                       for item in condition["conditions"])
        self.fail(f"Unknown condition {kind}")

    def allows(self, conditions, key="", operation="", former=base.EMPTY):
        return all(self.matches(condition, key, operation, former) for condition in conditions)

    def decision(self, key, former=base.EMPTY):
        if self.allows(self.auto["conditions"], key, former=former):
            return "on" if self.allows(self.command["if"], key, former=former) else "off"
        return None

    def test_existing_periods_and_unmodified_source(self):
        self.assertEqual(len(PROFILE["automation"]["triggers"]), 9)
        self.assertEqual(self.auto["triggers"][:-1], base.AUTOMATION["triggers"])
        self.assertEqual(self.auto["triggers"][-1], {"id": "vacances", "trigger": "time",
                                                    "at": VACATION})
        self.assertEqual(self.command["else"], base.AUTOMATION["actions"][0]["else"])
        self.assertEqual(self.sensor["availability"], base.STATUS["availability"])
        self.sim.now = base.when("08 09:00")
        self.assertEqual(self.decision("week_end"), "on")
        self.assertIsNone(self.decision("vacances"))
        self.sim.now = base.when("10 07:00")
        self.assertEqual(self.decision("semaine"), "on")
        self.assertEqual(self.decision("retour_prise"), "on")
        self.assertEqual(self.decision("retour_reseau"), "on")

    def test_preserve_baseline_countdown_and_failure_reporting(self):
        for state in ("on", "off"):
            self.states[base.SWITCH] = state
            for moment in ("08 08:50", "08 20:59", "08 21:00", "08 21:03", "09 22:30"):
                self.sim.now = base.when(moment)
                self.assertEqual(self.sim.render(self.sensor["state"]),
                                 self.sim.render(base.STATUS["state"]))

    def test_only_selected_clock_can_fire(self):
        self.states[MODE] = "on"
        for day, trigger in [("08", "week_end"), ("10", "semaine")]:
            self.sim.now = base.when(day + " 09:00")
            self.assertIsNone(self.decision(trigger))
            self.assertEqual(self.decision("demarrage"), "off")
            self.assertFalse(self.allows(self.extend["conditions"], operation="extend"))
            self.sim.now = base.when(day + " 10:00")
            self.assertEqual(self.decision("vacances"), "on")
            self.assertEqual(self.decision("retour_prise"), "on")
            self.assertTrue(self.allows(self.extend["conditions"], operation="extend"))
        self.states[VACATION] = self.states["input_datetime.demo_semaine"]
        self.sim.now = base.when("10 07:00")
        self.assertIsNone(self.decision("semaine"))
        self.assertEqual(self.decision("vacances"), "on")

    def test_vacation_countdown_across_weekend_and_early_extension(self):
        self.states[MODE] = "on"
        self.states[base.SWITCH] = "off"
        self.sim.device.last_changed = self.sim.now = base.when("09 21:00")
        self.assertEqual(self.sim.render(self.sensor["state"]), "Allumage à 10:00 · dans 13 h 00")
        self.states[base.SWITCH] = "on"
        self.states[VACATION] = "05:10:00"
        self.sim.now = base.when("10 06:00")
        self.assertTrue(self.allows(self.extend["conditions"], operation="extend"))
        self.assertEqual(self.decision("demarrage"), "on")
        self.assertEqual(self.sim.render(self.sensor["state"]), "Extinction à 21:00 · dans 15 h 00")

    def test_pause_no_new_activation_or_retry_and_keep_safety(self):
        self.states[ENABLED] = "off"
        self.sim.now = base.when("10 10:00")
        for key in ("demarrage", "retour_prise", "retour_reseau", "semaine", "week_end", "vacances"):
            self.assertIsNone(self.decision(key))
        self.assertEqual(self.sim.render(self.sensor["state"]), "Programme en pause")
        self.assertFalse(self.allows(self.extend["conditions"], operation="extend"))
        self.assertFalse(self.allows(self.cancel["conditions"], operation="cancel"))
        repeat = self.command["then"][1]["repeat"]
        self.assertTrue(self.allows(repeat["sequence"][0]["if"]))
        self.assertIn("stop", repeat["sequence"][0]["then"][0])
        self.assertEqual(repeat["sequence"][1:], base.AUTOMATION["actions"][0]["then"][1]
                         ["repeat"]["sequence"])
        self.sim.now = base.when("10 21:00")
        self.assertEqual(self.decision("extinction"), "off")
        self.states[base.SWITCH] = "off"
        self.assertIsNone(self.decision("extinction"))

    def test_extension_restart_cancel_and_safety_during_pause(self):
        self.states[MODE] = "on"
        self.states[base.REPORT] = "2025-02-08 21:30:00"
        self.assertIsNone(self.decision("extinction"))
        self.assertEqual(self.decision("retour_prise"), "on")
        self.assertTrue(self.allows(self.cancel["conditions"], operation="cancel"))
        self.assertIn("21:30", self.sim.render(self.sensor["state"]))
        self.sim.now = base.when("08 21:05")
        previous = self.states[base.REPORT]
        self.states[base.REPORT] = base.EMPTY
        self.assertEqual(self.decision("annulation", previous), "off")
        self.states[base.REPORT] = previous
        self.states[ENABLED] = "off"
        self.assertIsNone(self.decision("retour_reseau"))
        self.assertIsNone(self.decision("extinction"))
        self.sim.now = base.when("08 21:30")
        self.assertEqual(self.decision("report"), "off")
        self.sim.now += timedelta(minutes=3)
        self.assertEqual(self.sim.render(base.WATCH), "True")
        self.assertEqual(self.decision("controle_extinction"), "off")
        self.states[base.SWITCH] = "off"
        self.assertEqual(self.sim.render(base.WATCH), "False")

    def test_missing_helpers_and_absent_device(self):
        for broken in ({ENABLED: "unknown"}, {MODE: "unavailable"},
                       {MODE: "on", VACATION: "unavailable"},
                       {MODE: "on", VACATION: "13:45:00"},
                       {"input_datetime.demo_extinction": "11:00:00"}):
            self.states.update({ENABLED: "on", MODE: "off", VACATION: "10:00:00"})
            self.states.update(broken)
            self.assertIsNone(self.decision("retour_prise"))
            self.assertIsNone(self.decision("vacances"))
            self.assertEqual(self.sim.render(self.sensor["state"]), "Horaires indisponibles")
            self.assertEqual(self.decision("extinction"), "off")
        self.states["input_datetime.demo_extinction"] = "21:00:00"
        self.states[base.TRACKER] = "not_home"
        self.assertIsNone(self.decision("extinction"))
        self.assertEqual(self.sim.render(self.sensor["availability"]), "False")

    def test_refuse_drift_duplicate_and_invalid_ids(self):
        for patch in ({"enabled": MODE}, {"vacation": base.REPORT}, {"vacation_mode": "light.demo"},
                      {"vacation": "input_datetime.demo' or True"},
                      {"automation": self.auto}):
            with self.assertRaises(ValueError):
                compile_profile({**PROFILE, **patch})
        source = deepcopy(PROFILE)
        source["sensor"]["state"] = "{{ now() }}"
        with self.assertRaises(ValueError):
            compile_profile(source)


if __name__ == "__main__":
    unittest.main()
