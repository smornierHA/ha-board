"""Exercise the native clock and job compiler offline on fictitious calendars."""
import ast
import json
import re
import sys
import unittest
from datetime import datetime, time, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace
from zoneinfo import ZoneInfo

from jinja2 import Environment, StrictUndefined

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from program_engine import CLOCK, CYCLE, DUE, HEADER, render  # noqa: E402


ZONE = ZoneInfo("Europe/Paris")
HOME, BED, SPECIAL = "light.sample_a", "light.sample_b", "light.sample_season"
PROFILE = {
    "weekend": "binary_sensor.sample_weekend", "public": "calendar.sample_public",
    "leave": "calendar.sample_leave", "location": "Sample",
    "schoolday": "binary_sensor.sample_school", "breaks": "calendar.sample_breaks",
    "holiday": "input_boolean.sample_holiday", "vacation_mode": "input_boolean.sample_away",
    "stop": "input_datetime.sample_stop", "extension": "input_datetime.sample_extra",
    "plug": "switch.sample", "lamp": SPECIAL,
}


def parse(text, fallback):
    try:
        return json.loads(text)
    except (ValueError, TypeError):
        return fallback


class States(dict):
    def __call__(self, entity):
        return self.get(entity, "unknown")

    def __getitem__(self, entity):
        return SimpleNamespace(state=self(entity), last_changed=self.changed)


def slot(lamp=HOME, start=420, end=540, *, profile=0, index=0, on="bulb", value="", enabled=1):
    def edge(v):
        return f"fixed|{v}" if isinstance(v, int) else v
    return f"P|{lamp}|{profile}|{index}|{edge(start)}|{edge(end)}|{on}|{value}|{enabled}"


class ProgrammeClock(unittest.TestCase):
    def setUp(self):
        self.now = datetime(2025, 2, 7, 6, 0, tzinfo=ZONE)  # Friday
        self.states = States()
        self.states.changed = self.now
        self.set_states(weekend="off", public="off", leave="off", schoolday="on",
                        breaks="off", holiday="off", vacation_mode="off", plug="on",
                        stop="22:00:00", extension="2000-01-01 00:00:00")
        self.attrs = {(PROFILE["leave"], "location"): PROFILE["location"]}
        self.sun(453, 1072)
        env = Environment(undefined=StrictUndefined)
        env.tests["has_value"] = lambda e: self.states(e) not in ("unknown", "unavailable")
        env.tests["match"] = lambda value, pattern: bool(re.match(pattern, value))
        env.filters.update(from_json=parse, to_json=json.dumps)
        env.globals.update(
            states=self.states, has_value=env.tests["has_value"],
            is_state=lambda e, value: self.states(e) == value, now=lambda: self.now,
            state_attr=lambda e, k: self.attrs.get((e, k)), timedelta=timedelta,
            today_at=lambda t: datetime.combine(self.now.date(), time.fromisoformat(t), ZONE),
            as_datetime=lambda s, fallback: datetime.fromisoformat(s) if s else fallback,
            as_local=lambda d: d.astimezone(ZONE),
        )
        self.clock_template = env.from_string(render(CLOCK, PROFILE))
        self.due_template = env.from_string(render(DUE, PROFILE))

    def set_states(self, **kw):
        self.states.update({PROFILE[k]: v for k, v in kw.items()})

    def sun(self, rise, setting, offset=0):
        midnight = datetime.combine(self.now.date(), time(), ZONE) + timedelta(days=offset)
        for key, minute in (("next_rising", rise), ("next_setting", setting)):
            self.attrs["sun.sun", key] = (
                (midnight + timedelta(minutes=minute, seconds=38)).astimezone(timezone.utc).isoformat()
                if minute is not None else None)

    def clock(self):
        value = ast.literal_eval(self.clock_template.render().strip())
        self.states[CYCLE] = "v1:" + json.dumps(value)
        self.assertLessEqual(len(self.states(CYCLE)), 255)
        return value

    def due(self, minute, *periods, reason="tick", flags=None, former=None, fold=0):
        self.now = self.now.replace(hour=minute // 60, minute=minute % 60, fold=fold)
        if flags is None:
            flags = [f"L|{e}|1" for e in (HOME, BED, SPECIAL)]
        raw = self.due_template.render(
            rows=[HEADER, *flags, *periods], allowed=[HOME, BED, SPECIAL],
            bedroom=[BED], cycle=self.clock(), reason=reason,
            trigger={"from_state": {"state": former} if former else None})
        return ast.literal_eval(raw.strip())

    def test_calendar_precedence_and_feed_loss(self):
        self.assertEqual(self.clock()[0], ["2025-02-07", 453, 1072, 0, 0, 0])
        self.set_states(public="on", schoolday="off")
        self.assertEqual(self.clock()[0][3:], [1, 1, 0])
        self.set_states(leave="on", breaks="on", vacation_mode="on")
        self.assertEqual(self.clock()[0][3:], [2, 2, 2])
        self.attrs[PROFILE["leave"], "location"] = "Elsewhere"
        self.assertEqual(self.clock()[0][3:], [1, 2, 2])
        self.set_states(public="unknown", breaks="unavailable", vacation_mode="unknown")
        self.assertEqual(self.clock()[0][3:], [-1, -1, -1])
        self.assertEqual(self.due(420, slot(), slot(BED), slot(SPECIAL)), [])

    def test_clock_remembers_today_and_one_previous_day_only(self):
        self.states[CYCLE] = "v1:broken"
        original, = self.clock()
        self.sun(450, 1074, offset=1)
        self.assertEqual(self.clock(), [original])
        self.now += timedelta(days=1)
        self.set_states(weekend="on", schoolday="off")
        saturday = ["2025-02-08", 450, 1074, 1, 1, 1]
        self.assertEqual(self.clock(), [saturday, original])
        self.now += timedelta(days=1)
        self.sun(None, None)
        self.assertEqual(self.clock(), [["2025-02-09", -1, -1, 1, 1, 1], saturday])

    def test_bad_cache_is_discarded_without_losing_valid_schedules(self):
        self.sun(None, None)
        today = "2025-02-07"
        for invalid in (None, 42, "a", {}, ["abcdef"], [[today, 410.5, 960, 1, 1, 1]],
                        [[today, 410, 1440, 0, 1, 0]], [[today, 420, 930, True, 0, 0]],
                        [["2025-02-06", 410, 940, 0, 3, 0]], [[today, "410", 960, 1, 0, 0]],
                        [[today, 410, 960, 0, 1, 0]] * 3):
            with self.subTest(invalid=invalid):
                self.states[CYCLE] = "v1:" + json.dumps(invalid)
                self.assertEqual(self.clock(), [[today, -1, -1, 0, 0, 0]])
                self.assertEqual(self.due(420, slot())[0]["id"], HOME)

    def test_each_lamp_uses_its_own_calendar(self):
        self.set_states(public="on", holiday="on")
        periods = [slot(lamp, profile=profile) for lamp in (HOME, BED, SPECIAL)
                   for profile in range(3)]
        self.assertEqual([j["row"] for j in self.due(420, *periods)],
                         [slot(HOME, profile=1), slot(BED, profile=2), slot(SPECIAL)])

    def test_both_solar_edges_with_opposite_offsets(self):
        period = slot(start="rise|-15", end="set|28", on="sun", value="67")
        self.assertEqual(self.due(437, period), [])
        self.assertEqual(self.due(438, period),
                         [{"id": HOME, "action": "sun", "value": "67", "row": period}])
        self.sun(450, 1074, offset=1)
        self.assertEqual(self.due(1100, period),
                         [{"id": HOME, "action": "off", "value": "", "row": period}])
        self.assertEqual(self.due(1101, period), [])

    def test_solar_day_starts_in_local_time_and_missing_anchor_never_starts(self):
        self.sun(None, None)
        self.assertEqual(self.due(420, slot(start="rise|30"), slot(end="set|-15")), [])
        self.now = datetime(2025, 6, 9, 0, 0, tzinfo=ZONE)
        self.sun(350, 1275)
        self.assertEqual(self.clock()[0][1:3], [350, 1275])
        self.assertEqual(self.due(330, slot(start="rise|-20"))[0]["action"], "bulb")
        self.assertEqual(self.due(1255, slot(start="set|-20", end=1390))[0]["action"], "bulb")

    def test_fixed_cutoff_after_proven_crossing_with_lost_anchor(self):
        self.sun(453, 1072, offset=1)
        self.states["sun.sun"] = "above_horizon"
        self.states.changed = self.now.replace(hour=8, minute=5)
        morning = slot(start="rise|30", end=540)
        self.assertEqual(self.due(515, morning), [])
        self.assertEqual(self.due(540, morning)[0]["action"], "off")
        self.assertEqual(self.due(540, morning, slot(start=530, end=550, index=1)), [])
        self.states.changed = self.now.replace(hour=8, minute=45)
        self.assertEqual(self.due(540, morning), [])
        self.states["sun.sun"] = "below_horizon"
        self.states.changed = self.now.replace(hour=18, minute=15)
        evening = slot(SPECIAL, start="set|30", end=1320)
        self.set_states(extension="2025-02-07 22:30:00")
        self.assertEqual(self.due(1320, evening), [])
        self.assertEqual(self.due(1350, evening)[0]["action"], "off")
        self.assertEqual(self.due(1353, evening)[0]["action"], "off")
        self.assertEqual(self.due(1350, evening, reason="boot"), [])
        self.sun(None, None)
        self.assertEqual(self.due(1350, evening), [])

    def test_reject_fractional_scientific_and_whitespace_edges(self):
        for malformed in ("420.5", "4.20e2", "420 ", " 420", "420\n", "+420"):
            self.assertEqual(self.due(420, slot(start="fixed|" + malformed)), [])
            self.assertEqual(self.due(420, slot(start=320, end="fixed|" + malformed)), [])
        self.assertEqual(self.due(420, slot(start="rise|-33.8")), [])

    def test_overnight_uses_previous_profile_and_todays_sunrise(self):
        evening = slot(BED, "set|7", "rise|20", on="stars", value="scene.sample")
        self.assertEqual(self.due(1079, evening)[0]["action"], "stars")
        self.now += timedelta(days=1)
        self.set_states(weekend="on", schoolday="off")
        self.sun(449, 1074)
        self.assertEqual(self.due(469, evening)[0]["action"], "off")
        self.assertEqual(self.due(473, evening), [])
        self.assertEqual(self.due(1081, evening), [])

    def test_midnight_and_adjacent_periods(self):
        morning = slot(end=510)
        following = slot(start=510, end=660, index=1, on="temp", value="2900")
        self.assertEqual(self.due(510, morning, following),
                         [{"id": HOME, "action": "temp", "value": "2900", "row": following}])
        self.assertEqual(self.due(510, morning, slot(start=480, end=580, index=1)), [])
        late = slot(start=1100, end=0)
        self.now += timedelta(days=1)
        self.set_states(weekend="on")
        self.sun(449, 1074)
        self.assertEqual(self.due(0, late)[0]["action"], "off")
        self.assertEqual(self.due(0, late, slot(start=0, end=70, profile=1))[0]["action"], "bulb")

    def test_no_programme_no_replay_disabled_or_corrupt_entries(self):
        self.assertEqual(self.due(420), [])
        for flags in ([], [f"L|{HOME}|0"], [f"L|{HOME}|0", f"L|{HOME}|1"]):
            self.assertEqual(self.due(420, slot(), flags=flags), [])
        self.assertEqual(self.due(420, slot(enabled=0), slot("light.unsupported"),
                                  slot(index=24), slot(start=420, end=420), slot(start="rise|361"),
                                  slot(on="unknown"), slot(start="fixed|wrong"), "P|bad", 10), [])
        self.assertEqual(self.due(420, slot(), reason="boot"), [])
        self.assertEqual(self.due(420, slot(), reason="manual"), [])
        self.assertEqual(self.due(420, slot(), fold=1), [])

    def test_seasonal_extension_cancel_and_late_validation(self):
        period = slot(SPECIAL, start=420, end=1320)
        extra = "2025-02-07 22:30:00"
        self.set_states(extension=extra)
        self.assertEqual(self.due(1320, period), [])
        self.assertEqual(self.due(1323, period), [])
        self.assertEqual(self.due(1350, period)[0]["action"], "off")
        self.assertEqual(self.due(1353, period)[0]["action"], "off")
        self.set_states(plug="off")
        self.assertEqual(self.due(1353, period), [])
        self.set_states(plug="on")
        self.states.changed = self.now - timedelta(seconds=50)
        self.assertEqual(self.due(1353, period), [])
        self.set_states(extension="2000-01-01 00:00:00")
        self.assertEqual(self.due(1310, period, reason="cancel", former=extra), [])
        self.assertEqual(self.due(1330, period, reason="cancel", former=extra)[0]["action"], "off")
        self.assertEqual(self.due(1351, period, reason="cancel", former=extra), [])
        self.set_states(extension="2025-02-06 22:30:00")
        self.assertEqual(self.due(1320, period)[0]["action"], "off")

    def test_seasonal_recovery_excludes_other_lamps(self):
        periods = [slot(SPECIAL, end=1320), slot(end=1320)]
        for reason in ("boot", "plug", "network"):
            self.assertEqual(self.due(700, *periods, reason=reason),
                             [{"id": SPECIAL, "action": "bulb", "value": "", "row": periods[0]}])
            self.assertEqual(self.due(1350, *periods, reason=reason)[0]["action"], "off")

    def test_network_recovery_does_not_repeat_yesterdays_stop(self):
        self.clock()
        self.now += timedelta(days=1)
        self.sun(453, 1072)
        self.assertEqual(self.due(120, slot(SPECIAL, start=420, end=540), reason="network"), [])

    def test_extension_preserves_other_edges_and_manual_relight(self):
        first = slot(SPECIAL, start=420, end=540)
        second = slot(SPECIAL, start=700, end=1320, index=1)
        self.set_states(extension="2025-02-07 22:30:00")
        self.assertEqual(self.due(540, first, second)[0]["action"], "off")
        self.assertEqual(self.due(700, first, second)[0]["action"], "bulb")
        self.assertEqual(self.due(1330, first, second, reason="network")[0]["action"], "bulb")
        self.states.changed = self.now.replace(hour=22, minute=31)
        self.assertEqual(self.due(1353, first, second), [])

    def test_invalid_calendar_binding_is_not_rendered_as_code(self):
        with self.assertRaises(ValueError):
            render(CLOCK, dict(PROFILE, location="{{ states('sensor.sample') }}"))


if __name__ == "__main__":
    unittest.main()
