"""Public replay tests use invented data only."""

import json
import unittest
from dataclasses import replace
from datetime import datetime, timedelta, UTC
from decimal import Decimal as D
from pathlib import Path
from zoneinfo import ZoneInfo

from src.candidate.ev_charging.__main__ import run, encode
from src.candidate.ev_charging.detection import Reading, replay
from src.candidate.ev_charging.pricing import Tariff
from src.candidate.ev_charging.report import Evidence, statement


T = datetime(2032, 1, 2, 8, tzinfo=UTC)
MIN = timedelta(minutes=1)
RATE = Tariff(T, D("0.30"))
BASE = dict(vehicle="demo", zone=ZoneInfo("Europe/Paris"), capacity_kwh=40,
            efficiency=D(".80"), target_soc=85, tariffs=(RATE,), max_input_kw=11)


def point(minute, soc, charge=None, plug=None, remaining=None, **kw):
    stamp = T + MIN * minute
    return Reading(stamp, stamp + timedelta(seconds=30), soc, plug, charge, remaining, **kw)


IDLE = point(0, 40, "not_in_charge", "unplugged")
START = point(5, 40, "charge_in_progress", "plugged", 190)
NEXT = point(10, 42, "charge_in_progress", "plugged", 180)
STOP = point(15, 44, "not_in_charge", "unplugged", 180)
FULL = [IDLE, START, NEXT, STOP]


def analyse(rows, minute=16, **opts):
    return statement(readings=rows, as_of=T + minute * MIN, **(BASE | opts))


class DetectionTest(unittest.TestCase):
    def test_start_then_end_while_still_plugged(self):
        rows = [*FULL[:3], point(15, 44, "charge_ended", "plugged", 180)]
        ended = analyse(rows)
        self.assertEqual(ended["state"], "idle")
        self.assertIsNone(ended["live"])
        self.assertFalse(ended["history"][0]["partial"])
        later = analyse(rows + [point(20, 44, None, "unplugged")], 21)
        self.assertEqual(later["history"], ended["history"])
        self.assertEqual(later["state"], "unplugged")

    def test_probable_and_stale_remaining_after_removal(self):
        rows = [point(0, 50, remaining=210), point(5, 51, remaining=205),
                point(10, 51, remaining=200)]
        self.assertEqual(analyse(rows, 11)["state"], "probable")
        result = analyse(rows + [point(15, 51, plug="unplugged", remaining=200)])
        self.assertEqual(result["state"], "unplugged")
        self.assertIsNone(result["live"])
        self.assertTrue(result["history"][0]["partial"])
        self.assertIsNone(result["totals"]["month"]["euros"])

    def test_same_source_is_one_cycle_but_details_can_arrive_late(self):
        early = point(15, 44)
        late = replace(early, received=early.received + timedelta(seconds=4), plug="unplugged")
        rows = [*FULL[:3], early, late, replace(late, plug=None, received=T + MIN * 16)]
        result = analyse(rows)
        self.assertEqual(result["state"], "unplugged")
        self.assertEqual(len(result["history"]), 1)
        self.assertEqual(analyse(rows[::-1] + rows), result)

    def test_incomplete_or_expired_trend_is_not_charge(self):
        first = [point(0, 50, remaining=210), point(5, 51, remaining=205)]
        for last in (point(10, 52, remaining=205), point(10, 52, remaining=0),
                     point(10, 52, remaining=195, remaining_at=T), point(10, None, remaining=195),
                     point(10, 52, remaining=195, plug="unplugged")):
            result = analyse(first + [last])
            self.assertIsNone(result["live"])
            self.assertFalse(result["history"])

    def test_stale_full_battery_or_unplugged_jump_creates_nothing(self):
        late = replace(point(5, 100, "charge_in_progress"), received=T + MIN * 425)
        for last in (late, point(5, 100, plug="unplugged")):
            result = analyse([IDLE, last], 426)
            self.assertEqual(result["state"], "stale")
            self.assertFalse(result["history"])
            self.assertIsNone(result["live"])
        self.assertEqual(analyse([IDLE, late], 426)["last_soc"], 40)

    def test_unreliable_sources_do_not_revive_a_charge(self):
        future = replace(START, source=T + 7 * MIN)
        reordered = replace(START, received=T + 13 * MIN)
        self.assertEqual(analyse([IDLE, future], 8)["state"], "unplugged")
        self.assertEqual(analyse([IDLE, point(10, 41, plug="unplugged"), reordered])["state"],
                         "unplugged")
        self.assertEqual(analyse(FULL[:3], 20)["state"], "stale")
        self.assertTrue(analyse(FULL[:3], 20)["live"]["provisional"])

    def test_gap_never_bills_unseen_energy(self):
        result = analyse([*FULL[:3], point(35, 83, plug="unplugged")], 36)
        self.assertEqual(result["history"][0]["end_soc"], 42)
        self.assertEqual(result["history"][0]["reason"], "gap")
        self.assertEqual(result["totals"]["year"]["partial_count"], 1)

    def test_pause_is_not_energy_and_conflicts_are_not_confirmations(self):
        rows = [*FULL[:3], point(15, 42, "waiting_for_current_charge"),
                point(20, 52, "waiting_for_current_charge"), point(25, 52, plug="unplugged")]
        result = analyse(rows, 26)
        self.assertEqual(result["history"][0]["end_soc"], 42)
        self.assertEqual(result["totals"]["week"]["complete_count"], 0)
        conflict = analyse([IDLE, replace(START, plug="unplugged")], 6)
        self.assertEqual(conflict["state"], "conflict")
        self.assertIsNone(conflict["live"])

    def test_no_bridge_across_implausible_jump_or_missing_value_and_drop(self):
        for rows, reason in (([*FULL[:3], replace(STOP, soc=69)], "jump"),
                             ([*FULL[:3], point(15, None, "charge_in_progress"),
                               point(20, 28, plug="unplugged")], "decrease")):
            entry = analyse(rows, 21)["history"][0]
            self.assertEqual(entry["reason"], reason)
            self.assertTrue(entry["partial"])
            self.assertEqual(entry["end_soc"], 42)

    def test_invalid_times_and_missing_source_are_rejected(self):
        for patch in (dict(source=None), dict(source=T.replace(tzinfo=None)),
                      dict(soc=True), dict(soc=101), dict(remaining=-1)):
            with self.assertRaises(ValueError):
                replace(IDLE, **patch)


class ReportTest(unittest.TestCase):
    def test_mid_session_home_projection_and_target_below_soc(self):
        running = replace(NEXT, remaining_at=NEXT.source)
        opts = dict(evidence=(Evidence(START.source, "home", metered_kwh=D("1.2")),))
        live = analyse([IDLE, START, running], 11, **opts)["live"]
        self.assertEqual(live["remaining_min"], 180)
        self.assertEqual(live["quote"]["euros"], D("0.36"))
        self.assertEqual(live["to_target"]["euros"], D("6.45"))
        later = analyse(FULL, 11, target_soc=30, **opts)["live"]
        self.assertEqual(later["to_target"]["euros"], 0)
        self.assertIsNone(later["remaining_min"])

    def test_public_receipt_unknown_location_and_replay(self):
        result = analyse(FULL)
        self.assertIsNone(result["history"][0]["quote"]["euros"])
        self.assertEqual(result, analyse(FULL + FULL))
        payment = Evidence(START.source, "public", receipt_eur=D("3.57"))
        invoice = analyse(FULL, evidence=(payment,))
        self.assertEqual(invoice["totals"]["month"]["euros"], D("3.57"))
        self.assertIsNone(invoice["history"][0]["quote"]["tariff"])
        with self.assertRaises(ValueError):
            analyse(FULL[:3], evidence=(payment,))
        with self.assertRaises(ValueError):
            analyse(FULL, evidence=(Evidence(T, "home"),))

    def test_mid_charge_installation_is_never_complete(self):
        result = analyse(FULL[1:], evidence=(Evidence(START.source, "home"),))
        self.assertEqual(result["history"][0]["quote"]["euros"], D(".6"))
        self.assertEqual(result["totals"]["year"]["partial_count"], 1)
        self.assertIsNone(result["totals"]["year"]["euros"])

    def test_new_price_keeps_old_session_cost(self):
        later = [replace(v, source=v.source + 60 * MIN, received=v.received + 60 * MIN)
                 for v in FULL]
        info = (Evidence(START.source, "home"), Evidence(later[1].source, "home"))
        tariffs = (RATE, Tariff(T + 30 * MIN, D(".45")))
        result = analyse(FULL + later, 76, tariffs=tariffs, evidence=info)
        prices = [v["quote"]["euros"] for v in result["history"]]
        self.assertEqual(prices, [D("0.6"), D("0.9")])
        self.assertEqual(result["totals"]["month"]["euros"], D("1.5"))

    def test_conflicting_wait_is_not_an_unplug_event(self):
        self.assertEqual(analyse([point(10, 50, "waiting_for_current_charge", "unplugged")])
                         ["state"], "conflict")

    def test_example_contract(self):
        path = Path(__file__).resolve().parents[1] / "examples/ev-session.json"
        with path.open() as stream:
            result = json.loads(json.dumps(run(stream), default=encode))
        self.assertEqual(D(result["history"][0]["quote"]["grid_kwh"]), 1)
        self.assertEqual(D(result["totals"]["week"]["euros"]), D(".3"))


if __name__ == "__main__":
    unittest.main()
