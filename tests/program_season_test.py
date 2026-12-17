"""Verify the native seasonal handoff offline, with a fictitious switch."""
import json
import unittest
from copy import deepcopy

import native_lighting_test as native
import seasonal_lighting_test as seasonal
from program_legacy import REGISTER, guard
from program_season import branch


LAMP = "light.example_season"
ACTIVE = f"L|{LAMP}|1"
PAUSED = f"L|{LAMP}|0"
ROW = f"P|{LAMP}|0|0|fixed|420|fixed|1320|bulb||1"
JOB = {"id": LAMP, "action": "bulb", "row": ROW, "value": ""}


class SeasonalHandoff(unittest.TestCase):
    def setUp(self):
        self.ha = native.NativeLighting()
        self.ha.setUp()
        self.ha.data[REGISTER] = "v1"
        self.ha.attrs[REGISTER, "options"] = ["v1", ACTIVE, ROW]
        self.source = seasonal.compile_profile(seasonal.PROFILE)["automation"]
        self.original = deepcopy(self.source)
        self.action = branch(self.source, LAMP)
        self.pick = self.action["if"][1]["value_template"]
        assign, gate = self.action["then"]
        self.assign = assign["variables"]["hp_season_job"]
        self.current = gate["if"][0]["value_template"]
        self.window, = gate["then"]

    def test_only_one_matching_job(self):
        other = dict(JOB, id="light.example_other")
        for jobs in ([], [other], [JOB, JOB], [JOB, dict(JOB, action="off")], None, {}, ROW):
            self.assertFalse(self.ha.evaluate(self.pick, jobs=jobs))
        self.assertFalse(self.ha.evaluate(self.pick))
        for action in ("bulb", "off"):
            expected = dict(JOB, action=action)
            jobs = [other, expected]
            self.assertTrue(self.ha.evaluate(self.pick, jobs=jobs))
            picked = self.ha.evaluate(self.assign, jobs=jobs)
            self.assertEqual(picked, expected)
            self.assertTrue(self.ha.evaluate(self.current, hp_season_job=picked))
            self.assertEqual(self.ha.evaluate(self.window["if"][0], hp_season_job=picked),
                             action == "bulb")

    def test_refuse_stale_paused_or_other_ownership(self):
        for rows in ([ACTIVE], [PAUSED, ROW], [ACTIVE, PAUSED, ROW], [ROW],
                     [ACTIVE, ROW + "0"], None, ACTIVE + ROW):
            self.ha.attrs[REGISTER, "options"] = rows
            for action in ("bulb", "off"):
                self.assertFalse(self.ha.evaluate(self.current, hp_season_job=dict(JOB, action=action)))
        self.ha.attrs[REGISTER, "options"] = [ACTIVE, ROW]
        self.ha.data[REGISTER] = "unavailable"
        self.assertFalse(self.ha.evaluate(self.current, hp_season_job=JOB))

    def test_only_valid_light_rows(self):
        for job in ({}, {"id": LAMP, "row": ROW}, dict(JOB, action="stars"),
                    dict(JOB, id="light.all"), dict(JOB, row=ROW[:-1] + "0"),
                    dict(JOB, row=ROW.replace(LAMP, "light.example_other")),
                    dict(JOB, row=ROW.replace("bulb||", "sun|95|")), dict(JOB, row="")):
            self.ha.attrs[REGISTER, "options"] = [ACTIVE, job.get("row", "")]
            self.assertFalse(self.ha.evaluate(self.current, hp_season_job=job))

    def test_four_attempts_acknowledgement_and_network_guard_are_preserved(self):
        self.assertEqual(self.action["if"][0], self.original["conditions"][0])
        self.assertNotIn(seasonal.ENABLED, json.dumps(self.action))
        for direction in ("then", "else"):
            steps = self.window[direction]
            prior = self.original["actions"][0][direction]
            self.assertEqual(steps[0], prior[0])  # Already confirmed: skip all attempts.
            retry = steps[1]["repeat"]
            self.assertEqual(retry["for_each"], [10, 20, 30, 30])
            gate, *attempt = retry["sequence"]
            self.assertEqual(gate["if"][0]["condition"], "not")
            self.assertEqual(gate["if"][0]["conditions"][0]["value_template"], self.current)
            self.assertIn("stop", gate["then"][0])
            # Reuse the native tracker, opposite-state send guard, switch
            # feedback, bounded waits, success stop and dismiss operation.
            self.assertEqual(attempt, prior[1]["repeat"]["sequence"][-4:])
            self.assertEqual(steps[2]["if"][-1]["value_template"], self.current)
            self.assertEqual(steps[2]["then"], prior[2]["then"])
        self.assertEqual(self.source, self.original)

    def test_wrong_rule_or_scope_is_rejected(self):
        for lamp in ("light.all", "switch.example", "light.test'"):
            with self.assertRaises(ValueError):
                branch(self.source, lamp)
        with self.assertRaises(ValueError):
            branch(guard(self.source, "day", [LAMP]), LAMP)
        self.source["actions"][0]["else"][1]["repeat"]["for_each"] = [10]
        with self.assertRaises(ValueError):
            branch(self.source, LAMP)


if __name__ == "__main__":
    unittest.main()
