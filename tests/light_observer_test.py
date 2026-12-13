"""Offline behavior checks for the native light observer.

Render the actual Jinja and walk its queued actions against in-memory helpers.
No HA connection, service dispatcher, network, or access to domestic fixtures.
"""
import ast
import unittest
from datetime import datetime, time, timedelta
from functools import lru_cache
from pathlib import Path
from zoneinfo import ZoneInfo

import yaml
from jinja2 import Environment, StrictUndefined


DOC = yaml.safe_load((Path(__file__).resolve().parents[1] / "examples/light-observer.yaml").read_text())
TRIGGERS = {t["id"]: t for t in DOC["triggers"]}
TZ = ZoneInfo("Europe/Paris")
START = datetime.fromisoformat(DOC["variables"]["debut"]).astimezone(TZ)
END = START + timedelta(days=7)
G = "input_datetime.demo_essai_fin_galaxie"
P = "input_datetime.demo_essai_fin_pixels"
JOURNAL = "input_text.demo_essai_journal"
EFFECTS = "input_text.demo_essai_effets"
ANGLE = "input_text.demo_essai_soleil_angle"
OFFSET = "input_text.demo_essai_soleil_retard"
RESULT = "input_text.demo_essai_bilan_solaire"
ALLOWED = {
    "input_datetime.set_datetime": {G, P},
    "input_text.set_value": {JOURNAL, EFFECTS, ANGLE, OFFSET, RESULT},
    "logbook.log": {EFFECTS},
}


def at(day, clock):
    return datetime.combine(START.date() + timedelta(days=day), time.fromisoformat(clock), TZ)


def timestamp(value, default=None):
    if isinstance(value, str):
        try:
            value = datetime.fromisoformat(value)
        except ValueError:
            return default
    if isinstance(value, datetime):
        return (value if value.tzinfo else value.replace(tzinfo=TZ)).timestamp()
    return default


def formatted(value, pattern, local=True):
    return datetime.fromtimestamp(value, TZ if local else ZoneInfo("UTC")).strftime(pattern)


class Observer(unittest.TestCase):
    def setUp(self):
        self.data = {
            "sensor.demo_profil": "Ecole", "calendar.demo_vacances": "off",
            "sensor.demo_vacances": "", "person.demo_occupant": "home",
            "light.demo_a": "off", "light.demo_b": "unavailable",
            "light.demo_galaxie": "unavailable", "light.demo_pixels": "unavailable",
            G: "2000-01-01 00:00:00", P: "2000-01-01 00:00:00",
        }
        self.sun = {"elevation": -3.1, "rising": False}
        self.writes, self.logs = [], []
        self.failure = None
        env = Environment(undefined=StrictUndefined)
        env.filters["timestamp_custom"] = formatted
        env.globals.update(
            now=lambda: self.clock, as_timestamp=timestamp,
            today_at=lambda t: datetime.combine(self.clock.date(), time.fromisoformat(t), TZ),
            states=lambda e: self.data.get(e, "unknown"),
            is_state=lambda e, v: self.data.get(e) == v,
            has_value=lambda e: self.data.get(e) not in (None, "unknown", "unavailable"),
            state_attr=lambda e, k: self.sun.get(k) if e == "sun.sun" else
            (timestamp(self.data.get(e)) if k == "timestamp" else None),
        )
        self.compile = lru_cache(maxsize=64)(env.from_string)

    def render(self, source, ctx):
        if not isinstance(source, str) or ("{{" not in source and "{%" not in source):
            return source
        text = self.compile(source).render(ctx).strip()
        try:
            return ast.literal_eval(text)
        except (ValueError, SyntaxError):
            return text

    def variables(self, block, ctx):
        for key, source in block.items():
            ctx[key] = self.render(source, ctx)

    def condition(self, step, ctx):
        if step["condition"] == "template":
            return self.render(step["value_template"], ctx) is True
        if step["condition"] == "trigger":
            ids = step["id"]
            return ctx.get("trigger", {}).get("id") in (ids if isinstance(ids, list) else [ids])
        if step["condition"] == "time":
            return self.clock.time() >= time.fromisoformat(step["after"])
        self.fail(f"Unknown condition {step}")

    def execute(self, steps, ctx):
        for step in steps:
            if "variables" in step:
                self.variables(step["variables"], ctx)
            elif "condition" in step:
                if not self.condition(step, ctx):
                    return
            elif "if" in step:
                yes = all(self.condition(c, ctx) for c in step["if"])
                self.execute(step.get("then" if yes else "else", []), ctx.copy())
            elif "choose" in step:
                branch = next((b["sequence"] for b in step["choose"]
                               if all(self.condition(c, ctx) for c in b["conditions"])), step.get("default", []))
                self.execute(branch, ctx.copy())
            elif "repeat" in step:
                for item in step["repeat"]["for_each"]:
                    self.execute(step["repeat"]["sequence"], dict(ctx, repeat={"item": item}))
            elif step["action"] == "logbook.log":
                self.logs.append(self.render(step["data"]["message"], ctx))
            else:
                target = step["target"]["entity_id"]
                self.assertIn(target, ALLOWED[step["action"]])
                if target == self.failure:
                    self.assertTrue(step.get("continue_on_error"))
                    continue
                if target in (G, P):
                    value = formatted(self.render(step["data"]["timestamp"], ctx), "%Y-%m-%d %H:%M:%S")
                else:
                    value = self.render(step["data"]["value"], ctx)
                    self.assertLessEqual(len(value), 255)
                self.data[target] = value
                self.writes.append(target)

    def fire(self, key, moment, *, changed=None, restored=False):
        self.clock = moment
        ctx = {}
        if key:
            spec = TRIGGERS[key]
            ctx["trigger"] = {
                "id": key, "entity_id": spec.get("entity_id") if key != "point" else "light.demo_a",
                "from_state": None if restored else {"state": "Soirée"},
                "to_state": {"last_updated": changed or moment, "state": "on"},
            }
        self.variables(DOC["variables"], ctx)
        # A manual run can bypass the outer conditions.
        if key is None or all(self.condition(c, ctx) for c in DOC["conditions"]):
            self.execute(DOC["actions"], ctx)
        return self.data.get(JOURNAL, "")

    def test_strict_action_allowlist_including_unvisited_branches(self):
        def check(steps):
            for s in steps:
                kinds = set(s) - {"alias", "continue_on_error", "note"}
                if "action" in kinds:
                    action = s["action"]
                    self.assertIn(action, ALLOWED)
                    if action == "logbook.log":
                        self.assertEqual(kinds, {"action", "data"})
                        self.assertIn(s["data"]["entity_id"], ALLOWED[action])
                    else:
                        self.assertEqual(kinds, {"action", "data", "target"})
                        self.assertEqual(set(s["target"]), {"entity_id"})
                        self.assertIn(s["target"]["entity_id"], ALLOWED[action])
                        field = "timestamp" if action == "input_datetime.set_datetime" else "value"
                        self.assertEqual(set(s["data"]), {field})
                elif "if" in kinds:
                    self.assertLessEqual(kinds, {"if", "then", "else"})
                    check(s["then"])
                    check(s.get("else", []))
                elif "choose" in kinds:
                    self.assertLessEqual(kinds, {"choose", "default"})
                    for b in s["choose"]:
                        check(b["sequence"])
                    check(s.get("default", []))
                elif "repeat" in kinds:
                    self.assertEqual(kinds, {"repeat"})
                    check(s["repeat"]["sequence"])
                elif "condition" in kinds:
                    self.assertLessEqual(kinds, {"condition", "value_template"})
                else:
                    self.assertEqual(kinds, {"variables"})
        check(DOC["actions"])
        self.assertEqual(DOC["mode"], "queued")
        self.assertEqual(len(TRIGGERS), len(DOC["triggers"]))

    def test_seven_days_and_manual_bypass(self):
        for moment in (START - timedelta(seconds=1), END, END + timedelta(hours=8)):
            self.fire(None, moment)
            self.fire("demarrage", moment)
        self.fire("scene", START, changed=START - timedelta(seconds=1))
        self.assertFalse(self.writes or self.logs)
        self.assertIn("diagnostic", self.fire(None, START))
        self.fire("demarrage", END - timedelta(seconds=1))
        self.assertEqual(self.writes, [JOURNAL, JOURNAL])
        self.assertEqual(self.logs, [], "the tracked helper already creates a logbook entry")

    def test_mornings_and_holiday_priority(self):
        for key, t in (("ecole", "07:45:00"), ("ancien", "10:00:00"), ("maison", "10:30:00")):
            self.assertEqual(TRIGGERS[key]["at"], t)
        self.assertIn("arrêt école simulé", self.fire("ecole", at(1, "07:45")))
        self.assertIn("aucun arrêt maison", self.fire("maison", at(1, "10:30")))
        for profile in ("A la maison", "À la maison", "Vacances", "Vacances scolaires"):
            self.data["sensor.demo_profil"] = profile
            self.assertIn("aucun arrêt école", self.fire("ecole", at(2, "07:45")))
            self.assertIn("attente de 10 h 30", self.fire("ancien", at(2, "10:00")))
            self.assertIn("arrêt simulé (+30 min", self.fire("maison", at(2, "10:30")))
        self.data["sensor.demo_profil"] = "Ecole"
        self.data["calendar.demo_vacances"] = "on"
        self.assertIn("vacances", self.fire("maison", at(3, "10:30")))
        self.assertEqual(set(self.writes), {JOURNAL})

    def test_unknown_profile_absence_and_existing_light(self):
        self.data["sensor.demo_profil"] = "unavailable"
        self.assertIn("aucun arrêt maison", self.fire("maison", at(1, "10:30")))
        self.assertIn("abstention", self.fire("angle", at(1, "17:15")))
        self.data["sensor.demo_profil"] = "Ecole"
        for state in ("unknown", "unavailable", "not_home"):
            self.data["person.demo_occupant"] = state
            self.assertIn("abstention", self.fire("angle", at(2, "17:15")))
        self.data["person.demo_occupant"] = "home"
        self.data["light.demo_a"] = "on"
        self.assertIn("préserver", self.fire("retard", at(2, "17:30")))
        self.assertIn("G=unavailable", self.data[JOURNAL])

    def test_scene_burst_uses_source_time_and_ignores_restored_state(self):
        t = at(1, "00:00:02")
        self.fire("scene", t, restored=True)
        self.fire("nuit", at(1, "22:01"), restored=True)
        self.assertEqual(self.writes, [])
        for usec in (127422, 149949):
            self.assertIn(f".{usec}", self.fire("scene", t, changed=t.replace(microsecond=usec)))
        self.assertEqual(self.writes, [JOURNAL, JOURNAL])
        self.assertIn("demo_a", self.fire("point", t))

    def test_effects_across_midnight_and_restart(self):
        self.assertEqual([TRIGGERS[k]["at"] for k in ("galaxie", "pixels")], [G, P])
        self.assertEqual(TRIGGERS["nuit"]["to"], "Nuit")
        self.fire("nuit", at(0, "22:25:22"), changed=at(0, "22:25:20"))
        self.fire("nuit", at(0, "22:45"))
        self.fire("minuit", at(1, "00:00:15"))
        self.fire("demarrage", at(1, "00:10"))
        self.assertNotIn(EFFECTS, self.data)
        for target in (G, P):
            self.assertEqual(timestamp(self.data[target]), at(1, "00:25:20").timestamp())
            self.assertEqual(self.writes.count(target), 1)
        self.fire("demarrage", at(1, "00:28"))
        self.fire("reprise", at(1, "00:29"))
        self.fire("controle", at(1, "04:00"))
        self.assertEqual(self.writes.count(EFFECTS), 2)
        self.assertEqual(sum("arrêt simulé à +2 h" in line for line in self.logs), 2)

    def test_seven_nights_simultaneous_deadlines(self):
        for n in range(7):
            self.fire("nuit", at(n, "21:30"))
            self.fire("galaxie", at(n, "23:30"))
            self.fire("pixels", at(n, "23:30"))
            self.fire("controle", at(n + 1, "04:00"))
        self.assertEqual(self.writes.count(EFFECTS), 14)
        self.assertEqual(len(set(self.data[EFFECTS].split())), 14)

    def test_failed_first_timer_does_not_block_second(self):
        self.failure = G
        self.fire("nuit", at(0, "21:30"))
        self.fire("pixels", at(0, "23:30"))
        self.assertNotIn(G, self.writes)
        self.assertEqual(self.writes.count(EFFECTS), 1)
        self.assertTrue(self.data[EFFECTS].startswith("P"))

    def test_distinct_effect_deadlines_and_recovery(self):
        self.fire("nuit", at(0, "22:15"))
        self.data[P] = at(1, "00:20").strftime("%Y-%m-%d %H:%M:%S")
        self.fire("galaxie", at(1, "00:15"))
        self.assertEqual(self.writes.count(EFFECTS), 1)
        self.assertTrue(self.data[EFFECTS].startswith("G"))
        self.fire("reprise", at(1, "00:19"))
        self.assertEqual(self.writes.count(EFFECTS), 1)
        self.fire("pixels", at(1, "00:20"))
        self.assertTrue(self.data[EFFECTS].split()[1].startswith("P"))
        self.assertEqual(self.writes.count(EFFECTS), 2)

    def test_threshold_and_sunset_contracts(self):
        self.assertEqual(TRIGGERS["angle"]["options"]["threshold"], {"type": "below", "value": {"number": -3}})
        self.assertEqual(TRIGGERS["retard"]["options"]["offset"], {"minutes": 30})
        for elevation, rising in ((-3.1, True), (None, False), (-15, False)):
            self.sun.update(elevation=elevation, rising=rising)
            self.fire("angle", at(1, "17:12"))
        self.assertFalse(self.writes)

    def test_seven_paired_dates_signed_mean_and_range(self):
        for n in range(1, 8):
            self.fire("angle", at(n, "17:10"))
            self.fire("angle", at(n, "17:14"))  # no second sample on the same date
            self.fire("retard", at(n, "17:20") + timedelta(seconds=n))
        self.assertEqual(len(self.data[ANGLE].split()), 7)
        self.assertEqual(len(self.data[OFFSET].split()), 7)
        self.assertIn("7/7", self.data[RESULT])
        self.assertIn("604 s", self.data[RESULT])
        self.assertIn("−3° 0 s, +30 6 s", self.data[RESULT])
        self.assertIn("−3° plus stable", self.data[RESULT])

    def test_missing_pairs_never_match_across_dates(self):
        self.fire("retard", at(1, "17:00"))
        self.fire("angle", at(2, "17:20"))
        self.assertIn("attente", self.data[RESULT])
        self.fire("retard", at(3, "17:12"))
        self.fire("angle", at(3, "17:14"))
        self.assertIn("1/7", self.data[RESULT])
        self.assertIn("-120 s", self.data[RESULT])
        self.assertIn("provisoire", self.data[RESULT])

    def test_logbook_summary_before_and_after_first_pair(self):
        self.assertIn("attente", self.fire("bilan", START))
        self.fire("angle", at(1, "17:14"))
        self.fire("retard", at(1, "17:27"))
        self.assertIn(self.data[RESULT], self.fire("bilan", at(1, TRIGGERS["bilan"]["at"])))


if __name__ == "__main__":
    unittest.main()
