"""Render the generated native lighting templates against a fictitious household.

These offline contracts exercise scheduling and response handling. They do not
dispatch services or emulate the Home Assistant event loop.
"""
import ast
import json
import sys
import unittest
from datetime import datetime, time, timedelta, timezone
from functools import lru_cache
from pathlib import Path
from zoneinfo import ZoneInfo

from jinja2 import Environment, StrictUndefined


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from native_lighting import change, compile_profile  # noqa: E402

P = json.loads((ROOT / "examples/native-lighting.json").read_text())
TZ = ZoneInfo("Europe/Paris")


def timestamp(value, default=None):
    if isinstance(value, str):
        try:
            value = datetime.fromisoformat(value)
        except ValueError:
            return default
    if isinstance(value, datetime):
        return (value if value.tzinfo else value.replace(tzinfo=TZ)).timestamp()
    return default


class NativeLighting(unittest.TestCase):
    def setUp(self):
        self.config = compile_profile(P)
        self.now = datetime(2025, 2, 3, 12, tzinfo=TZ)
        self.data, self.attrs = {}, {}
        self.set_states(schoolday="on", breaks="off", holiday="off", tomorrow="on",
                        tomorrow_breaks="off", weekend="off", public_day="off",
                        leave="off", person="home", room="off", asleep="off",
                        hours="22.0", minutes="5.0", sun=self.at("17:00"))
        env = Environment(undefined=StrictUndefined)
        env.filters["to_json"] = json.dumps
        env.tests.update(
            is_state=lambda e, value: self.data.get(e) == value,
            has_value=lambda e: self.data.get(e) not in (None, "unknown", "unavailable"),
        )
        env.globals.update(
            is_state=env.tests["is_state"], has_value=env.tests["has_value"],
            states=lambda e: self.data.get(e, "unknown"),
            state_attr=lambda e, k: self.attrs.get((e, k)),
            now=lambda: self.now, timedelta=timedelta, as_timestamp=timestamp,
            today_at=lambda t: datetime.combine(self.now.date(), time.fromisoformat(t), TZ),
            as_datetime=lambda value: datetime.fromtimestamp(value, timezone.utc),
            as_local=lambda value: value.astimezone(TZ),
        )
        self.compile = lru_cache(maxsize=64)(env.from_string)

    def set_states(self, **values):
        self.data.update({P[key]: value for key, value in values.items()})

    def at(self, clock, days=0):
        date = self.now.date() + timedelta(days=days)
        return datetime.combine(date, time.fromisoformat(clock), TZ).isoformat()

    def evaluate(self, source, **context):
        if not isinstance(source, str):
            return source
        return ast.literal_eval(self.compile(source).render(context).strip())

    def sensor(self, key):
        entity = P[key]
        options = self.config["sensors"][entity]
        rendered = self.compile(options["state"]).render().strip()
        self.assertLessEqual(len(rendered), 255)
        if key.endswith("line"):
            return json.loads(rendered)
        self.assertEqual(options["device_class"], "timestamp")
        self.data[entity] = "unknown" if rendered == "None" else rendered
        return self.data[entity]

    def test_no_return_from_missing_or_restored_presence(self):
        for config in self.config["automations"][1:3]:
            guard = config["conditions"][0]["value_template"]
            for item in (None, {"state": "unknown"}, {"state": "unavailable"}, {"state": "home"}):
                self.assertFalse(self.evaluate(guard, trigger={"id": "return", "from_state": item}))
            self.assertTrue(self.evaluate(guard, trigger={"id": "return", "from_state": {"state": "away"}}))

    def test_catchup_resets_only_the_sleep_flag(self):
        self.sensor("wake")
        self.sensor("bed")
        self.set_states(asleep="on")
        self.assertEqual(self.branch(1, "sync"), [
            {"action": "input_boolean.turn_off", "target": {"entity_id": P["asleep"]}}])
        self.now = self.now.replace(hour=19)
        self.assertEqual(self.branch(1, "sync"), [])
        self.assertNotIn("sync", [t["id"] for t in self.config["automations"][2]["triggers"]])

    def test_one_missing_leaf_does_not_cancel_other_retries(self):
        a, b = P["ambience"]
        self.data.update({a: "on", b: "on"})
        calls, _, error = self.simulate([a, b], "off", [{a: "unavailable"}, {b: "off"}])
        self.assertEqual(calls, [[a, b], [b]])
        self.assertTrue(error)

    def test_bad_profiles_rejected(self):
        for patch in ({"accent": P["night"][0]}, {"extras": P["ambience"]},
                      {"ambience": [P["room"]]}, {"night": []}, {"offset": 60},
                      {"school_end": P["early"]}, {"extras": ["switch.example"]},
                      {"location": "{{ injected }}"}):
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                compile_profile({**P, **patch})

    def test_school_break_and_unavailable_calendar(self):
        self.assertEqual(self.sensor("wake"), self.at(P["early"]))
        self.assertEqual(self.sensor("end"), self.at(P["school_end"]))
        for key in ("schoolday", "breaks", "holiday"):
            previous = self.data[P[key]]
            self.data[P[key]] = "off" if previous == "on" else "on"
            self.assertEqual(self.sensor("wake"), self.at(P["late"]))
            self.assertEqual(self.sensor("end"), self.at(P["home_end"]))
            self.data[P[key]] = "unavailable"
            self.assertEqual(self.sensor("wake"), "unknown")
            self.assertEqual(self.sensor("end"), "unknown")
            self.data[P[key]] = previous

    def test_bedtime_uses_tomorrow_and_checks_inputs(self):
        self.assertEqual(self.sensor("bed"), self.at(P["regular_bed"]))
        self.set_states(tomorrow_breaks="on")
        self.assertEqual(self.sensor("bed"), self.at("22:05"))
        self.set_states(minutes="60")
        self.assertEqual(self.sensor("bed"), "unknown")
        self.set_states(minutes="5", hours="unknown")
        self.assertEqual(self.sensor("bed"), "unknown")
        self.set_states(hours="22", tomorrow="unavailable")
        self.assertEqual(self.sensor("bed"), "unknown")

    def test_shared_schedule_uses_home_location_holidays_weekend(self):
        for weekend, public, leave, location, rest in (
                ("off", "off", "off", None, False),
                ("off", "off", "on", "Elsewhere", False),
                ("off", "off", "on", P["location"], True),
                ("off", "on", "off", None, True),
                ("on", "off", "off", None, True)):
            self.set_states(weekend=weekend, public_day=public, leave=leave)
            self.attrs[P["leave"], "location"] = location
            self.assertEqual(self.sensor("opened"), self.at(P["rest_on" if rest else "work_on"]))
            self.assertEqual(self.sensor("closed"), self.at(P["rest_off" if rest else "work_off"]))
            morning = [[self.data[P["opened"]], self.data[P["closed"]]]]
            self.assertEqual(self.sensor("morningline"), morning)
            self.assertEqual(self.sensor("bothline"), morning + [[self.at("17:20"), self.at("00:00", 1)]])

    def test_unavailable_and_stale_dates_do_not_invent_slots(self):
        self.set_states(weekend="unknown", sun="unavailable")
        self.assertEqual(self.sensor("opened"), "unknown")
        self.assertEqual(self.sensor("closed"), "unknown")
        self.assertEqual(self.sensor("bothline"), [])
        self.set_states(opened=self.at("06:00", -1), closed=self.at("08:00", -1),
                        solar=self.at("17:18", -1), sun=self.at("17:00", 1))
        self.assertEqual(self.sensor("bothline"), [])

    def test_anchor_survives_sunset_and_rolls_at_local_midnight(self):
        self.now = self.now.replace(hour=18)
        self.set_states(solar="2025-02-03 17:18:00", sun=self.at("17:00", 1))
        self.assertEqual(self.sensor("bothline"), [[self.at("17:18"), self.at("00:00", 1)]])
        self.now = self.now.replace(day=4, hour=0)
        self.assertEqual(self.sensor("bothline"), [[self.at("17:20"), self.at("00:00", 1)]])

    def test_presence_manual_off_and_actual_scene(self):
        self.sensor("bed")
        night = [[self.at("17:20"), self.at(P["school_end"], 1)]]
        self.assertEqual(self.sensor("nightline"), night)
        self.now = self.now.replace(hour=18)
        self.assertEqual(self.sensor("nightline"), [])
        self.set_states(person="not_home")
        self.assertEqual(self.sensor("nightline"), night)
        self.now = self.now.replace(hour=23)
        self.assertEqual(self.sensor("nightline"), [])
        self.set_states(person="home", room="on", selector="Reading")
        self.assertEqual(self.sensor("nightline"), [])
        self.set_states(selector=P["scene_name"])
        self.assertEqual(self.sensor("nightline"), night)
        self.set_states(tomorrow_breaks="on")
        self.assertEqual(self.sensor("nightline"), [[self.at("17:20"), self.at(P["home_end"], 1)]])

    def test_overnight_cutoff_and_next_slot_across_both_dst_changes(self):
        for month, day in ((3, 30), (10, 26)):
            self.now = datetime(2025, month, day, 0, 1, tzinfo=TZ)
            self.set_states(room="on", selector=P["scene_name"], schoolday="off",
                            solar=self.at("17:20", -1), sun=self.at("17:00"))
            end = self.sensor("end")
            self.sensor("bed")
            previous = [self.at("17:20", -1), self.at(P["home_end"])]
            self.assertNotEqual(previous[0][-6:], previous[1][-6:])
            upcoming = [self.at("17:20"), self.at(P["school_end"], 1)]
            self.assertEqual(self.sensor("nightline"), [previous, upcoming])
            self.now = datetime.fromisoformat(end).astimezone(TZ)
            self.assertEqual(self.sensor("nightline"), [upcoming])

    def branch(self, index, trigger):
        """Find the first matching route. Use a fixed fictitious local sunset."""
        automation = self.config["automations"][index]
        self.assertIn(trigger, [event["id"] for event in automation["triggers"]])

        def passes(rule):
            if isinstance(rule, str):
                return self.evaluate(rule) is True
            kind = rule["condition"]
            if kind == "trigger":
                return trigger in rule["id"]
            if kind == "state":
                entities = rule["entity_id"]
                if isinstance(entities, str):
                    entities = [entities]
                return all(self.data.get(entity) == rule["state"] for entity in entities)
            if kind == "sun":
                self.assertEqual(rule["after"], "sunset")
                self.assertEqual(rule["after_offset"], "00:20:00")
                return self.now.isoformat() >= self.at("17:20")
            if kind in ("or", "and"):
                return (any if kind == "or" else all)(passes(c) for c in rule["conditions"])
            self.fail(f"Unsupported rule {kind}")

        for branch in automation["actions"][0]["choose"]:
            if all(passes(rule) for rule in branch["conditions"]):
                return branch["sequence"]
        return []

    def test_solar_refresh_after_morning_and_deduplication(self):
        plan, guard, write = self.config["automations"][0]["actions"]
        self.assertEqual(write["action"], "input_datetime.set_datetime")
        self.assertEqual(write["target"]["entity_id"], P["solar"])

        def refresh(event):
            planned = self.evaluate(plan["variables"]["planned"], trigger={"id": event})
            if self.evaluate(guard["value_template"], planned=planned):
                return self.evaluate(write["data"]["timestamp"], planned=planned)

        self.now = self.now.replace(hour=6)
        self.assertIsNone(refresh("boot"))
        self.now = self.now.replace(hour=11)
        expected = timestamp(self.at("17:20"))
        self.assertEqual(refresh("forecast"), expected)
        self.set_states(sun=self.at("17:00", 1))
        self.now = self.now.replace(hour=17)
        self.assertIsNone(refresh("boot"))
        self.assertEqual(refresh("setting"), expected)
        self.attrs[P["solar"], "timestamp"] = expected - 1
        self.assertIsNone(refresh("setting"))

    def test_sleep_updates_only_flag_without_forcing_scene(self):
        self.sensor("bed")
        self.sensor("wake")
        self.sensor("end")
        on = [{"action": "input_boolean.turn_on", "target": {"entity_id": P["asleep"]}}]
        off = [{"action": "input_boolean.turn_off", "target": {"entity_id": P["asleep"]}}]
        self.assertEqual(self.branch(1, "sleep"), on)
        self.assertEqual(self.branch(1, "return"), [])
        self.now = self.now.replace(hour=23)
        self.assertEqual(self.branch(1, "return"), on)
        self.now = self.now.replace(hour=5)
        self.assertEqual(self.branch(1, "return"), on)
        self.set_states(asleep="on")
        self.now = self.now.replace(hour=6, minute=30)
        self.assertEqual(self.branch(1, "return"), off)
        self.assertEqual(self.branch(1, "wake"), off)

    def test_evening_return_requires_darkness_offset_and_room_off_before_bed(self):
        self.sensor("bed")
        self.data.update(dict.fromkeys(P["night"], "off"))
        self.data["sun.sun"] = "below_horizon"
        self.now = self.now.replace(hour=17, minute=19)
        self.assertEqual(self.branch(2, "return"), [])
        self.now = self.now.replace(minute=21)
        steps = self.branch(2, "return")
        self.assertEqual(steps, self.branch(2, "evening"))
        send, wait, _ = steps[0]["repeat"]["sequence"]
        self.assertEqual(send["action"], "scene.turn_on")
        self.assertEqual(send["target"]["entity_id"], P["scene"])
        for entity, state in (("sun.sun", "above_horizon"), (P["room"], "on"),
                              (P["asleep"], "on"), (P["person"], "unknown"),
                              (P["night"][0], "unavailable"), (P["bed"], "unknown")):
            saved = self.data[entity]
            self.data[entity] = state
            self.assertEqual(self.branch(2, "return"), [])
            self.data[entity] = saved
        self.now = self.now.replace(hour=23)
        self.assertEqual(self.branch(2, "return"), [])
        self.data[P["night"][0]] = "on"
        self.assertFalse(self.evaluate(wait["wait_template"]))
        self.data[P["night"][1]] = "on"
        self.assertTrue(self.evaluate(wait["wait_template"]))

    def test_morning_protects_manual_scene_and_extras_unless_away(self):
        self.set_states(selector="Reading")
        self.assertEqual(self.branch(2, "day"), [])
        self.set_states(selector=P["scene_name"])
        self.assertEqual(self.branch(2, "day")[0]["variables"]["targets"], P["night"])
        self.set_states(person="unavailable")
        self.assertEqual(self.branch(2, "away"), [])
        self.assertEqual(self.branch(2, "day"), [])
        self.set_states(person="not_home")
        self.assertEqual(self.branch(2, "away")[0]["variables"]["targets"], P["night"] + P["extras"])

    def test_shared_room_unique_targets_by_event(self):
        for event in ("open", "close", "evening", "midnight"):
            steps = self.branch(3, event)
            targets = [P["accent"]] if event == "evening" else [P["accent"], *P["ambience"]]
            self.assertCountEqual(steps[0]["variables"]["targets"], targets)
            action = "light.turn_on" if event in ("open", "evening") else "light.turn_off"
            self.assertEqual(steps[2]["repeat"]["sequence"][0]["action"], action)

    def simulate(self, lights, desired, responses):
        """Apply one simulated return per send. Fail if a fourth send is possible."""
        guard = "{{ is_state('" + P["person"] + "', 'home') }}"
        initial, select, loop, final = change(lights, desired, guards=[guard])
        ctx, calls = {}, []

        def assign(step):
            for key, source in step["variables"].items():
                ctx[key] = self.evaluate(source, **ctx)

        def allowed(tests):
            return all(self.evaluate(condition, **ctx) is True for condition in tests)

        def check_error(step):
            if allowed(step["if"]):
                stop, = step["then"]
                self.assertTrue(stop["error"])
                return stop["stop"]

        assign(initial)
        assign(select)
        repeat = loop["repeat"]
        send, wait, loss, recheck = repeat["sequence"]
        self.assertEqual(send["action"], "light.turn_" + desired)
        self.assertTrue(send["continue_on_error"])
        self.assertTrue(wait["continue_on_timeout"])
        self.assertEqual(wait["timeout"], "00:00:06")
        for index in range(1, 5):
            ctx["repeat"] = {"index": index}
            if not allowed(repeat["while"]):
                return calls, ctx["skipped"], check_error(final)
            self.assertLessEqual(index, 3)
            calls.append(self.evaluate(send["target"]["entity_id"], **ctx))
            self.data.update(responses[index - 1] if index <= len(responses) else {})
            ctx["wait"] = {"completed": self.evaluate(wait["wait_template"], **ctx)}
            assign(loss)
            assign(recheck)
        self.fail("Retry loop exceeded limit")

    def test_select_leaves_skip_offline_and_do_not_reacquire_manual_changes(self):
        a, b = P["ambience"]
        c, d, e = P["accent"], *P["night"]
        self.data.update({a: "off", b: "off", c: "on", d: "unknown", e: "unavailable"})
        calls, skipped, error = self.simulate([a, b, b, c, d, e], "on", [
            {a: "on", c: "off", d: "off"}, {b: "on"}])
        self.assertEqual(calls, [[a, b], [b]])
        self.assertEqual(skipped, [d, e])
        self.assertIsNone(error)

    def test_off_confirmation_stops_after_first_send_or_noop(self):
        a, b = P["night"]
        self.data.update({a: "on", b: "off"})
        self.assertEqual(self.simulate([a, b], "off", [{a: "off"}]), ([[a]], [], None))
        self.assertEqual(self.simulate([a, b], "off", []), ([], [], None))

    def test_retry_stops_on_lost_guard_or_connectivity(self):
        a = P["accent"]
        self.data[a] = "on"
        calls, _, error = self.simulate([a], "off", [{P["person"]: "not_home"}])
        self.assertEqual(calls, [[a]])
        self.assertTrue(error)
        self.set_states(person="home")
        calls, _, error = self.simulate([a], "off", [{a: "unavailable"}])
        self.assertEqual(calls, [[a]])
        self.assertTrue(error)

    def test_three_unconfirmed_attempts_report_error(self):
        a = P["accent"]
        self.data[a] = "on"
        calls, _, error = self.simulate([a], "off", [])
        self.assertEqual(calls, [[a], [a], [a]])
        self.assertTrue(error)


if __name__ == "__main__":
    unittest.main()
