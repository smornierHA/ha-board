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
SCRIPT = yaml.safe_load((ROOT / "scheduled-light-extension.yaml").read_text())
REPORT = "input_datetime.demo_report"
EMPTY = "2000-01-01 00:00:00"
GATE = AUTOMATION["conditions"][-1]["value_template"]
RECOVERY = AUTOMATION["actions"][0]["if"][0]["conditions"][-1]["value_template"]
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
            REPORT: EMPTY,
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

    def render(self, template, **kwargs):
        return self.env.from_string(template).render(**kwargs).strip()

    def gate(self, key, former=EMPTY):
        return self.render(GATE, trigger={"id": key, "from_state": {"state": former}}) == "True"

    def extend(self):
        choice = SCRIPT["sequence"][0]["choose"][1]
        self.assertEqual(self.render(choice["conditions"][0]["value_template"],
                                     operation="extend"), "True")
        allowed = self.render(choice["conditions"][-1]["value_template"])
        if allowed == "True":
            action = choice["sequence"][0]
            self.assertEqual(action["target"]["entity_id"], REPORT)
            self.data[REPORT] = self.render(action["data"]["datetime"])
        return allowed == "True"

    def cancel(self):
        choice = SCRIPT["sequence"][0]["choose"][0]
        self.assertEqual(self.render(choice["conditions"][0]["value_template"],
                                     operation="cancel"), "True")
        former = self.data[REPORT]
        self.data[REPORT] = choice["sequence"][0]["data"]["datetime"]
        return self.gate("annulation", former)

    def test_lovelace_schedule_wiring(self):
        view = yaml.safe_load((ROOT / "compact-room.yaml").read_text())["views"][0]
        card, = view["cards"]
        self.assertEqual(card["type"], "custom:home-plan-card")
        room, = card["rooms"]
        self.assertEqual(card["start_room"], room["id"])
        self.assertIs(card["compact_controls"], True)
        self.assertNotIn("compact_controls", room)  # Inherit house density.
        self.assertEqual(card["timeline_mode"], "arriere-plan")
        self.assertEqual(room["timeline_mode"], "micro-barre")
        scheduled, = [m for m in card["markers"] if "schedule" in m]
        self.assertEqual(scheduled["room"], room["id"])
        self.assertEqual(scheduled["timeline_mode"], "detaille")
        self.assertIn(scheduled["entity"], self.data)
        self.assertTrue(scheduled["hide_when_unavailable"])
        times = {t["id"]: t["at"] for t in AUTOMATION["triggers"] if t["trigger"] == "time"}
        self.assertEqual(scheduled["schedule"], {
            "weekday_entity": times["semaine"], "weekend_entity": times["week_end"],
            "off_entity": times["extinction"], "extension_entity": times["report"],
            "script_entity": "script.demo_prolongation",
        })
        self.assertEqual(times["report"], REPORT)
        for key in times.values():
            self.assertIn(key, STATUS["state"])
        screen, = card["cover_options"]
        self.assertIn(screen["entity"], room["entities"])
        self.assertEqual(screen["max_position"], 90)
        self.assertTrue(screen["invert_position"])

    def test_extend_once_cancel_early(self):
        self.now = when("08 19:45")
        self.assertEqual(self.render(STATUS["state"]), "Extinction à 21:00 · dans 1 h 15")
        self.assertTrue(self.extend())
        self.assertEqual(self.render(STATUS["state"]), "Extinction à 21:30 · dans 1 h 45")
        self.assertFalse(self.extend())
        self.assertFalse(self.cancel())
        self.assertEqual(self.data[REPORT], EMPTY)
        self.assertEqual(self.render(STATUS["state"]), "Extinction à 21:00 · dans 1 h 15")
        self.assertTrue(self.gate("extinction"))

    def test_skip_original_preserve_manual_off_and_resume_at_restart(self):
        self.now = when("08 19:45")
        self.extend()
        self.now = when("08 21:00")
        self.assertFalse(self.gate("extinction"))
        self.now += timedelta(minutes=3)
        self.assertEqual(self.render(WATCH), "False")
        self.assertTrue(self.gate("demarrage"))
        self.assertEqual(self.render(RECOVERY), "True")
        self.assertEqual(self.render(STATUS["state"]), "Extinction à 21:30 · dans 27 min")
        self.assertTrue(self.cancel())
        self.assertEqual(self.render(RECOVERY), "False")
        self.assertFalse(self.cancel())

    def test_late_failure_and_shifted_watch(self):
        self.now = when("08 20:59")
        self.extend()
        self.now = when("08 21:30")
        self.assertTrue(self.gate("report"))
        self.assertEqual(self.render(RECOVERY), "False")
        self.assertIn("en cours", self.render(STATUS["state"]))
        self.now += timedelta(minutes=3)
        self.assertIn("Extinction non confirmée · 21:30", self.render(STATUS["state"]))
        self.assertEqual(self.render(WATCH), "True")
        self.device.last_changed = when("08 21:32")
        self.assertEqual(self.render(WATCH), "False")

    def test_one_date_only(self):
        self.now = when("08 11:15")
        self.extend()
        self.now = when("09 11:15")
        self.assertTrue(self.gate("extinction"))
        self.assertEqual(self.render(STATUS["state"]), "Extinction à 21:00 · dans 9 h 45")
        self.assertTrue(self.extend())
        self.assertEqual(self.data[REPORT], "2025-02-09 21:30:00")
        self.data["input_datetime.demo_extinction"] = "21:45:00"
        self.assertFalse(self.gate("report"))
        self.assertTrue(self.gate("extinction"))

    def test_midnight_and_restart(self):
        self.data["input_datetime.demo_extinction"] = "23:45:00"
        self.now = when("08 21:00")
        self.extend()
        self.now = when("09 00:05")
        self.assertEqual(self.render(RECOVERY), "True")
        self.assertEqual(self.render(STATUS["state"]), "Extinction à 00:15 · dans 10 min")
        self.now = when("09 00:15")
        self.assertTrue(self.gate("report"))
        self.assertEqual(self.render(RECOVERY), "False")
        self.now += timedelta(minutes=3)
        self.assertEqual(self.render(WATCH), "True")
        self.now = when("09 14:30")
        self.assertIn("23:45", self.render(STATUS["state"]))

    def test_script_never_writes_base_time(self):
        for choice in SCRIPT["sequence"][0]["choose"]:
            self.assertEqual(len(choice["sequence"]), 1)
            self.assertEqual(choice["sequence"][0]["action"], "input_datetime.set_datetime")
            self.assertEqual(choice["sequence"][0]["target"]["entity_id"], REPORT)
        by_id = {t["id"]: t for t in AUTOMATION["triggers"]}
        self.assertEqual(by_id["report"]["at"], REPORT)
        self.assertEqual(by_id["annulation"]["to"], EMPTY)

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
