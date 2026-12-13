"""Offline regression fixtures for the scheduled-light examples.

These checks render the actual templates and inspect the retry sequence.
They do not emulate the HA runtime or contact an actual device.
"""
import unittest
from datetime import datetime, time, timedelta
from pathlib import Path
from types import SimpleNamespace
from zoneinfo import ZoneInfo

import yaml
from jinja2 import Environment, StrictUndefined


ROOT = Path(__file__).resolve().parents[1] / "examples"
AUTOMATION = yaml.safe_load((ROOT / "scheduled-light.yaml").read_text())
STATUS = yaml.safe_load((ROOT / "scheduled-light-status.yaml").read_text())
ZONE = ZoneInfo("Europe/Paris")
SWITCH = "switch.demo_guirlande"
TRACKER = "device_tracker.demo_guirlande"
WATCH = next(t["value_template"] for t in AUTOMATION["triggers"]
             if t["id"] == "controle_extinction")


def when(text):
    return datetime.fromisoformat("2025-02-" + text).replace(tzinfo=ZONE)


class States(dict):
    def __call__(self, entity):
        return self.get(entity, "unknown")


class TestScheduledLight(unittest.TestCase):
    def setUp(self):
        self.now = when("08 21:00")
        self.last = when("08 09:00")
        self.running = 0
        self.device = SimpleNamespace(last_changed=when("08 09:01"))
        self.data = States({
            SWITCH: "on", "light.demo_guirlande": "on", TRACKER: "home",
            "input_datetime.demo_semaine": "07:00:00",
            "input_datetime.demo_weekend": "09:00:00",
            "input_datetime.demo_extinction": "21:00:00",
        })
        self.data.switch = SimpleNamespace(demo_guirlande=self.device)
        self.env = Environment(undefined=StrictUndefined)
        self.env.globals.update(
            now=lambda: self.now, states=self.data, timedelta=timedelta,
            today_at=lambda x: datetime.combine(self.now.date(), time.fromisoformat(x), ZONE),
            state_attr=lambda e, k: {"last_triggered": self.last, "current": self.running}[k],
            has_value=lambda e: self.data(e) not in ("unknown", "unavailable"),
            is_state=lambda e, state: self.data(e) == state,
            as_timestamp=lambda d, default=None: d.timestamp() if d else default,
        )

    def render(self, template):
        return self.env.from_string(template).render().strip()

    def test_deadline_unconfirmed_and_backup(self):
        self.running = 1
        self.assertIn("Extinction en cours", self.render(STATUS["state"]))
        self.running = 0
        self.now += timedelta(minutes=2)
        self.assertIn("non confirmée", self.render(STATUS["state"]))
        self.assertEqual(self.render(WATCH), "False")
        self.now += timedelta(minutes=1)
        self.assertEqual(self.render(WATCH), "True")
        self.now += timedelta(minutes=1)
        self.assertEqual(self.render(WATCH), "False")
        self.now = when("09 00:01")
        self.assertIn("non confirmée", self.render(STATUS["state"]))

    def test_manual_changes_after_deadline(self):
        self.now = when("08 21:03")
        self.last = when("08 21:00")
        self.device.last_changed = when("08 21:02")
        self.assertEqual(self.render(WATCH), "False")
        self.assertNotIn("non confirmée", self.render(STATUS["state"]))
        self.data[SWITCH] = "off"
        self.assertEqual(self.render(WATCH), "False")
        self.assertEqual(self.render(STATUS["state"]), "Allumage à 09:00 · dans 11 h 57")

    def test_sunday_to_monday(self):
        self.now = when("09 20:59")
        self.assertEqual(self.render(STATUS["state"]), "Extinction à 21:00 · dans 1 min")
        self.data[SWITCH] = "off"
        self.device.last_changed = self.now = when("09 21:00")
        self.assertEqual(self.render(STATUS["state"]), "Allumage à 07:00 · dans 10 h 00")

    def test_disconnect(self):
        self.assertEqual(self.render(STATUS["availability"]), "True")
        self.data[TRACKER] = "not_home"
        self.assertEqual(self.render(STATUS["availability"]), "False")
        self.data[TRACKER] = "home"
        self.data[SWITCH] = "unavailable"
        self.assertEqual(self.render(STATUS["availability"]), "False")
        self.assertEqual(self.render(WATCH), "False")
        self.data[SWITCH] = "on"
        self.assertEqual(self.render(STATUS["availability"]), "True")

    def test_schedule_and_recovery(self):
        by_id = {t["id"]: t for t in AUTOMATION["triggers"]}
        self.assertEqual(by_id["extinction"]["at"], "input_datetime.demo_extinction")
        self.assertEqual(by_id["week_end"]["weekday"], ["sat", "sun"])
        self.assertEqual(by_id["semaine"]["weekday"], ["mon", "tue", "wed", "thu", "fri"])
        self.assertEqual(by_id["demarrage"]["event"], "start")
        self.assertEqual(by_id["retour_prise"]["entity_id"], SWITCH)
        self.assertEqual(by_id["retour_reseau"]["entity_id"], TRACKER)
        self.assertEqual(AUTOMATION["mode"], "restart")
        self.assertGreaterEqual(AUTOMATION["trace"]["stored_traces"], 15)

    def test_retries_and_confirmation(self):
        for name, goal, opposite in [("then", "on", "off"), ("else", "off", "on")]:
            initial, attempts, failed = AUTOMATION["actions"][0][name]
            self.assertEqual(initial["if"][0]["state"], goal)
            retry = attempts["repeat"]
            self.assertEqual(retry["for_each"], [10, 20, 30, 30])
            absent, guard, wait, check = retry["sequence"]
            self.assertEqual(absent["if"][0]["state"], "not_home")
            self.assertEqual(guard["if"][0]["state"], opposite)
            command = guard["then"][0]
            self.assertEqual(command["action"], "switch.turn_" + goal)
            self.assertEqual(command["target"]["entity_id"], SWITCH)
            self.assertTrue(command["continue_on_error"])
            self.assertTrue(wait["continue_on_timeout"])
            self.data[SWITCH] = opposite
            self.assertEqual(self.render(wait["wait_template"]), "False")
            self.data[SWITCH] = goal
            self.assertEqual(self.render(wait["wait_template"]), "True")
            self.assertEqual(check, initial)
            self.assertIn("stop", check["then"][-1])
            self.assertEqual(failed["then"][0]["action"], "persistent_notification.create")
            self.assertTrue(failed["then"][-1]["error"])


if __name__ == "__main__":
    unittest.main()
