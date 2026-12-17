"""Replay ownership changes on the fictitious shared and seasonal rules."""
import unittest
from copy import deepcopy

import native_lighting_test as native
import seasonal_lighting_test as seasonal
from program_legacy import REGISTER, guard
from shared_lighting import compile_shared


P = native.P
DAILY = "light.example_daily"
NIGHT = P["night"]
LIVING = [P["accent"], *P["ambience"]]


class LegacyGuard(unittest.TestCase):
    def setUp(self):
        self.ha = native.NativeLighting()
        self.ha.setUp()
        self.ha.data[REGISTER] = "v1"
        self.rows = ["v1"]
        self.ha.attrs[REGISTER, "options"] = self.rows
        _, _, private, shared = compile_shared(P)["automations"]
        daily = seasonal.compile_profile(seasonal.PROFILE)["automation"]
        self.rules = {"day": (daily, [DAILY]), "living": (shared, LIVING),
                      "bedroom": (private, NIGHT)}

    def apply(self, kind):
        config, lights = self.rules[kind]
        return guard(config, kind, lights)

    def route(self, kind, index):
        return self.apply(kind)["actions"][0]["choose"][index]

    def condition(self, rule):
        return self.ha.evaluate(rule["value_template"])

    def targets(self, route, pending=None):
        sequence = route["sequence"]
        retry = sequence[2]["repeat"]["sequence"]
        current = sequence[0]["variables"]["targets"] if pending is None else pending
        kept = self.ha.evaluate(retry[0]["variables"]["targets"], targets=current)
        checks = retry[1]["if"][0]
        self.assertEqual(checks["condition"], "or")
        empty, *other = checks["conditions"]
        if self.ha.evaluate(empty, targets=kept) or any(
                not self.condition(c["conditions"][0]) for c in other):
            self.assertIn("stop", retry[1]["then"][0])
            return []
        self.assertTrue(kept)
        self.assertEqual(retry[2]["target"], {"entity_id": "{{ targets }}"})
        return kept

    def test_exactly_once_and_originals_unchanged(self):
        before = deepcopy(self.rules)
        for kind, (source, lights) in self.rules.items():
            with self.subTest(kind=kind):
                result = self.apply(kind)
                self.assertEqual(guard(result, kind, lights[::-1]), result)
                for key in ("triggers", "trace", "alias", "description", "mode"):
                    self.assertEqual(result[key], source[key])
                result["triggers"].clear()
        self.assertEqual(self.rules, before)

    def test_all_shared_paths_unchanged_until_a_light_is_detached(self):
        self.rows.extend([f"L|{P['accent']}_other|1", f"L|{P['accent']}|10",
                          f"S|{P['accent']}|1"])
        for index, expected in enumerate([LIVING, [P["accent"]], LIVING]):
            self.assertEqual(self.targets(self.route("living", index)), expected)
        self.assertEqual(self.targets(self.route("bedroom", 0)), NIGHT + P["extras"])
        self.assertEqual(self.targets(self.route("bedroom", 1), [NIGHT[1]]), [NIGHT[1]])
        self.assertTrue(self.condition(self.route("bedroom", 2)["conditions"][0]))

    def test_paused_or_enabled_custom_programmes_never_receive_a_shared_command(self):
        for active in (0, 1):
            self.rows[1:] = [f"L|{P['accent']}|{active}"]
            for index in (0, 2):
                self.assertEqual(self.targets(self.route("living", index)), P["ambience"])
            self.assertEqual(self.targets(self.route("living", 1)), [])
        self.rows.extend(f"L|{lamp}|1" for lamp in P["ambience"])
        self.assertEqual(self.targets(self.route("living", 2)), [])

    def test_retry_rechecks_current_ownership_without_adding_new_targets(self):
        rule = self.route("living", 0)
        self.assertEqual(self.targets(rule), LIVING)
        pending = LIVING[1:]
        self.rows.append(f"L|{pending[0]}|0")
        self.assertEqual(self.targets(rule, pending), pending[1:])
        self.rows.pop()
        self.assertEqual(self.targets(rule, pending[1:]), pending[1:])

    def test_indivisible_scene_and_morning_stop_preserve_independent_departures(self):
        evening = self.route("bedroom", 2)
        morning = self.route("bedroom", 1)
        away = self.route("bedroom", 0)
        self.rows.append(f"L|{NIGHT[0]}|1")
        self.assertFalse(self.condition(evening["conditions"][0]))
        self.assertFalse(self.condition(evening["sequence"][0]["repeat"]["while"][0]))
        self.assertFalse(self.condition(evening["sequence"][1]["if"][0]))
        self.assertFalse(self.condition(morning["conditions"][0]))
        self.assertEqual(self.targets(morning, [NIGHT[1]]), [])
        self.assertEqual(self.targets(away), NIGHT[1:] + P["extras"])
        self.rows.append(f"L|{P['extras'][0]}|0")
        self.assertEqual(self.targets(away), NIGHT[1:])
        self.rows[1:] = []
        self.assertTrue(self.condition(evening["conditions"][0]))

    def test_daily_still_has_exception_watch_and_all_confirmations(self):
        result = self.apply("day")
        source = self.rules["day"][0]
        check = result["conditions"].pop(0)
        self.assertTrue(self.condition(check))
        for direction in ("then", "else"):
            actions = result["actions"][0][direction][1]["repeat"]["sequence"]
            stop = actions.pop(0)
            self.assertEqual(stop["if"][0], {"condition": "not", "conditions": [check]})
            self.assertIn("stop", stop["then"][0])
        self.assertEqual(source, result)
        for value in (0, 1):
            self.rows[1:] = [f"L|{DAILY}|{value}"]
            self.assertFalse(self.condition(check))

    def test_registry_unavailable_fails_closed(self):
        for state, rows in (("unavailable", ["v1"]), ("unknown", ["v1"]),
                            ("v1", None), ("v1", []), ("v1", "v1"), ("v1", {"v1": 1})):
            self.ha.data[REGISTER] = state
            self.ha.attrs[REGISTER, "options"] = rows
            self.assertFalse(self.condition(self.apply("day")["conditions"][0]))
            self.assertFalse(self.condition(self.route("bedroom", 2)["conditions"][0]))
            self.assertEqual(self.targets(self.route("living", 0)), [])

    def test_wrong_targets_services_and_partial_migration_rejected(self):
        living, _ = self.rules["living"]
        for invalid in [[], ["light.bad'"], ["switch.one"], LIVING * 2, LIVING[:1]]:
            with self.assertRaises(ValueError):
                guard(living, "living", invalid)
        with self.assertRaises(ValueError):
            guard(living, "bedroom", LIVING)
        with self.assertRaises(ValueError):
            guard(living, "other", LIVING)
        with self.assertRaises(ValueError):
            guard(self.apply("day"), "day", ["light.other"])
        partial = self.apply("living")
        partial["actions"][0]["choose"][1] = living["actions"][0]["choose"][1]
        with self.assertRaises(ValueError):
            guard(partial, "living", LIVING)
        changed = deepcopy(living)
        send = changed["actions"][0]["choose"][2]["sequence"][2]["repeat"]["sequence"][0]
        send["target"]["entity_id"] = "light.example_room"
        with self.assertRaises(ValueError):
            guard(changed, "living", LIVING)
        changed = deepcopy(living)
        changed["actions"][0]["choose"][0]["sequence"][1]["variables"]["targets"] = ["light.all"]
        with self.assertRaises(ValueError):
            guard(changed, "living", LIVING)
        with self.assertRaises(ValueError):
            guard(self.rules["day"][0], "day", ["light.all"])


if __name__ == "__main__":
    unittest.main()
