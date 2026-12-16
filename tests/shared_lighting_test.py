"""Offline contracts for the shared controls. No Home Assistant connection."""
import json
import unittest
from datetime import datetime

import native_lighting_test as legacy
from shared_lighting import compile_shared


P = legacy.P


class SharedLighting(unittest.TestCase):
    def setUp(self):
        # Reuse the native suite's strict Jinja, calendar, light, and trigger fixtures.
        self.ha = legacy.NativeLighting()
        self.ha.setUp()
        self.config = self.ha.config = compile_shared(P)
        self.b = self.config["settings"]["bedroom"]
        self.l = self.config["settings"]["living"]
        self.data = self.ha.data
        self.at = self.ha.at
        self.sensor = self.ha.sensor
        self.branch = self.ha.branch
        self.data.update({h["entity_id"]: str(h["value"]) for h in self.config["helpers"]})
        self.data.update(dict.fromkeys(P["night"], "off"))
        self.data["sun.sun"] = "below_horizon"
        self.refresh()

    def refresh(self):
        for room in (self.b, self.l):
            key = room["dusk"]
            rendered = self.ha.compile(self.config["sensors"][key]["state"]).render().strip()
            self.data[key] = "unknown" if rendered == "None" else rendered
        for key in ("wake", "end", "bed", "opened", "closed"):
            self.sensor(key)

    def test_setup_contract_and_existing_identities(self):
        base = legacy.compile_profile(P)
        self.assertEqual(self.config["automations"][:2], base["automations"][:2])
        self.assertEqual(set(self.config["sensors"]),
                         set(base["sensors"]) | {self.b["dusk"], self.l["dusk"]})
        helpers = self.config["helpers"]
        self.assertEqual(len({h["entity_id"] for h in helpers}), 21)
        for h in helpers:
            self.assertNotIn("initial", h["config"])
            self.assertEqual(h["entity_id"].split(".")[1], h["config"]["name"].lower().replace(" ", "_"))
        self.assertEqual(self.sensor("wake"), self.at(P["early"]))
        self.assertEqual(self.sensor("end"), self.at(P["school_end"]))
        self.assertEqual(self.sensor("bed"), self.at(P["regular_bed"]))
        self.assertEqual(self.sensor("opened"), self.at(P["work_on"]))
        self.assertEqual(self.sensor("closed"), self.at(P["work_off"]))
        self.assertEqual(self.data[self.b["dusk"]], self.at("17:20"))
        self.assertEqual(self.data[self.l["dusk"]], self.at("17:20"))

    def test_bad_values_and_collisions_are_rejected(self):
        for patch in ({"offset": 1.5}, {"regular_bed": "17:59"}, {"rest_bed": "24:00"},
                      {"prefix": "a'b"}, {"opened": P["closed"]}, {"wake": self.b["dusk"]},
                      {"work_on": "05:75"}):
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                compile_shared({**P, **patch})

    def test_all_profiles_and_tomorrow_independent_from_today(self):
        self.ha.set_states(schoolday="off", tomorrow="off", public_day="on")
        self.assertEqual(self.sensor("wake"), self.at(P["late"]))
        self.assertEqual(self.sensor("end"), self.at(P["home_end"]))
        self.assertEqual(self.sensor("bed"), self.at(P["rest_bed"]))
        self.assertEqual(self.sensor("opened"), self.at(P["rest_on"]))
        self.assertEqual(self.sensor("closed"), self.at(P["rest_off"]))
        self.data[self.b["vacation"]["wake"]] = "08:40:00"
        self.data[self.b["vacation"]["end"]] = "10:40:00"
        self.data[self.b["vacation"]["bed"]] = "22:47:00"
        self.data[self.l["vacation"]["start"]] = "07:51:00"
        self.data[self.l["vacation"]["end"]] = "10:12:00"
        self.ha.set_states(holiday="on", leave="on", hours="17", minutes="32")
        self.assertEqual(self.sensor("wake"), self.at("08:40"))
        self.assertEqual(self.sensor("end"), self.at("10:40"))
        self.assertEqual(self.sensor("bed"), self.at(P["rest_bed"]))
        self.assertEqual(self.sensor("opened"), self.at(P["rest_on"]))
        self.ha.attrs[P["leave"], "location"] = P["location"]
        self.assertEqual(self.sensor("opened"), self.at("07:51"))
        self.assertEqual(self.sensor("closed"), self.at("10:12"))
        self.ha.set_states(holiday="off", tomorrow_breaks="on")
        self.assertEqual(self.sensor("bed"), self.at("22:47"))
        self.assertEqual(self.sensor("nightline"), [[self.at("17:20"), self.at("10:40", 1)]])
        self.assertEqual(self.sensor("end"), self.at(P["home_end"]))

    def test_unknown_calendar_and_invalid_start(self):
        self.ha.set_states(weekend="unavailable", tomorrow="unknown", breaks="unknown")
        for key in ("wake", "end", "bed", "opened", "closed"):
            self.assertEqual(self.sensor(key), "unknown")
        self.ha.set_states(weekend="off", breaks="off")
        self.data[self.l["weekday"]["start"]] = "10:55:00"
        self.assertEqual(self.sensor("opened"), "unknown")
        self.assertEqual(self.sensor("closed"), self.at(P["work_off"]))
        self.data[self.b["weekday"]["end"]] = "11:00:00"
        self.assertEqual(self.sensor("end"), "unknown")
        self.data[self.b["offset"]] = "unavailable"
        self.refresh()
        self.assertEqual(self.data[self.b["dusk"]], "unknown")
        self.assertEqual(self.data[self.l["dusk"]], self.at("17:20"))

    def test_dusk_deviations_are_independent_and_survive_sunset(self):
        self.data[self.l["offset"]] = "9.0"
        self.data[self.b["offset"]] = "45.0"
        self.refresh()
        self.assertEqual(self.data[self.b["dusk"]], self.at("17:45"))
        self.assertEqual(self.data[self.l["dusk"]], self.at("17:09"))
        self.ha.set_states(solar=self.at("17:20"), sun=self.at("17:00", 1))
        self.ha.now = self.ha.now.replace(hour=17, minute=12)
        self.refresh()
        self.assertTrue(self.branch(3, "evening"))
        self.assertFalse(self.branch(2, "return"))
        self.ha.now = self.ha.now.replace(minute=45)
        self.assertTrue(self.branch(2, "return"))
        self.assertEqual(self.branch(2, "evening"), self.branch(2, "return"))
        for key, value in (("sun.sun", "above_horizon"), (P["asleep"], "on"),
                           (P["person"], "not_home"), (P["room"], "on"),
                           (P["night"][0], "unavailable"), (self.b["dusk"], self.at("17:45", -1))):
            with self.subTest(key=key):
                previous = self.data[key]
                self.data[key] = value
                self.assertFalse(self.branch(2, "return"))
                self.data[key] = previous

    def test_night_guard_rechecked_on_every_attempt(self):
        self.ha.now = self.ha.now.replace(hour=18)
        retry = self.branch(2, "evening")[0]["repeat"]["while"]
        self.assertIn({"condition": "state", "entity_id": self.b["enabled"], "state": "on"}, retry)
        self.assertIn({"condition": "state", "entity_id": "sun.sun", "state": "below_horizon"}, retry)
        self.assertTrue(any(self.b["dusk"] in clause for clause in retry if isinstance(clause, str)))
        self.assertTrue(any(P["bed"] in clause for clause in retry if isinstance(clause, str)))
        self.assertTrue(any(c.get("entity_id") == P["night"] for c in retry if isinstance(c, dict)))

    def test_suspension_never_disables_a_safety_cutoff(self):
        self.ha.now = self.ha.now.replace(hour=18)
        self.ha.set_states(selector=P["scene_name"])
        self.assertTrue(self.branch(3, "open"))
        self.assertTrue(self.branch(3, "evening"))
        self.assertTrue(self.branch(2, "evening"))
        for key in (self.b["enabled"], self.l["morning_enabled"], self.l["evening_enabled"]):
            self.data[key] = "off"
        self.assertFalse(self.branch(3, "open"))
        self.assertFalse(self.branch(3, "evening"))
        self.assertFalse(self.branch(2, "evening"))
        self.assertFalse(self.branch(2, "return"))
        self.assertTrue(self.branch(3, "close"))
        self.assertTrue(self.branch(3, "midnight"))
        self.assertTrue(self.branch(2, "day"))
        for key in ("nightline", "morningline", "bothline"):
            self.assertEqual(self.sensor(key), [])

    def test_custom_stop_across_midnight_and_late_summer(self):
        self.assertEqual(self.sensor("bothline")[-1], [self.at("17:20"), self.at("00:00", 1)])
        self.data[self.l["stop"]] = "21:35:00"
        self.assertEqual(self.sensor("bothline")[-1], [self.at("17:20"), self.at("21:35")])
        self.assertIn({"trigger": "time", "at": self.l["stop"], "id": "custom_stop"},
                      self.config["automations"][3]["triggers"])
        self.ha.set_states(solar=self.at("21:36"))
        self.ha.now = self.ha.now.replace(hour=21, minute=36)
        self.refresh()
        self.assertEqual(self.sensor("bothline"), self.sensor("morningline"))
        self.assertFalse(self.branch(3, "evening"))

    def test_only_one_cutoff_even_if_both_midnight_listeners_fire(self):
        living = self.config["automations"][3]
        self.assertIn({"trigger": "time", "at": "00:00:00", "id": "midnight"}, living["triggers"])
        guard = living["conditions"][0]["value_template"]

        def accepted(event, hour):
            self.ha.now = self.ha.now.replace(hour=hour)
            return self.ha.evaluate(guard, trigger={"id": event, "platform": "time"})

        for stop in ("00:00:00", "unknown", "unavailable", "13:45:00", "20:59:00", "22:01:03"):
            self.data[self.l["stop"]] = stop
            self.assertTrue(accepted("midnight", 0))
            self.assertFalse(accepted("custom_stop", 0))
            self.assertFalse(accepted("custom_stop", 13))
            self.assertFalse(accepted("custom_stop", 22))
            if stop != "00:00:00":
                self.ha.now = self.ha.now.replace(hour=18)
                self.assertFalse(self.branch(3, "evening"))
        for stop in ("21:00:00", "22:05:00", "23:59:00"):
            self.data[self.l["stop"]] = stop
            self.assertFalse(accepted("midnight", 0))
            self.assertFalse(accepted("custom_stop", 0))
            self.assertTrue(accepted("custom_stop", int(stop[:2])))
            self.assertEqual(self.branch(3, "custom_stop"), self.branch(3, "midnight"))

    def test_failed_members_preserve_the_program_but_do_not_light_anything(self):
        self.ha.now = self.ha.now.replace(hour=18)
        self.ha.set_states(room="on", selector=P["scene_name"])
        expected = [[self.at("17:20"), self.at(P["school_end"], 1)]]
        self.assertEqual(self.sensor("nightline"), expected)
        self.ha.set_states(room="off")
        self.assertEqual(self.sensor("nightline"), [])  # a genuine manual off
        self.data[P["night"][0]] = "unavailable"
        self.assertEqual(self.sensor("nightline"), expected)
        self.assertFalse(self.branch(2, "return"))
        self.data[P["night"][1]] = "unknown"
        self.ha.set_states(selector="unavailable")
        self.assertEqual(self.sensor("nightline"), expected)
        self.assertFalse(self.branch(2, "evening"))
        self.data.update(dict.fromkeys(P["ambience"] + [P["accent"]], "unavailable"))
        self.assertEqual(len(self.sensor("bothline")), 2)
        self.assertEqual(len(self.sensor("morningline")), 1)

    def test_dst_preserves_overnight_slot_on_offline_members(self):
        for month, day in ((3, 30), (10, 26)):
            self.ha.now = datetime(2025, month, day, 0, 1, tzinfo=legacy.TZ)
            self.ha.set_states(room="off", selector="unknown", schoolday="off",
                               solar=self.at("17:20", -1), sun=self.at("17:00"))
            self.data[P["night"][1]] = "unavailable"
            self.data[self.b["offset"]] = "35.0"
            self.refresh()
            previous = [self.at("17:35", -1), self.at(P["home_end"])]
            self.assertNotEqual(previous[0][-6:], previous[1][-6:])
            upcoming = [self.at("17:35"), self.at(P["school_end"], 1)]
            self.assertEqual(self.sensor("nightline"), [previous, upcoming])
            self.ha.now = datetime.fromisoformat(self.sensor("end")).astimezone(legacy.TZ)
            self.assertEqual(self.sensor("nightline"), [upcoming])

    def test_no_physical_on_setup_or_reload(self):
        private, living = self.config["automations"][2:]
        for rule in (private, living):
            guard = rule["conditions"][-1]["value_template"]
            self.assertFalse(self.ha.evaluate(guard))
            self.assertTrue(self.ha.evaluate(guard, trigger={"platform": "time", "id": "evening"}))
            for platform in ("homeassistant", "event", "state"):
                self.assertFalse(self.ha.evaluate(guard, trigger={"id": "evening", "platform": platform}))
            for item in rule["triggers"]:
                if item["trigger"] != "time":
                    self.assertEqual((item["trigger"], item["entity_id"]), ("state", P["person"]))
            self.assertNotIn("homeassistant", json.dumps(rule["triggers"]))
        guard = private["conditions"][-1]["value_template"]
        for before in ("unknown", "unavailable", "not_home"):
            arrival = {"id": "return", "platform": "state",
                       "from_state": {"state": before}, "to_state": {"state": "home"}}
            self.assertEqual(self.ha.evaluate(guard, trigger=arrival), before == "not_home")


if __name__ == "__main__":
    unittest.main()
