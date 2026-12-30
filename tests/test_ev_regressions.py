"""Fresh false values, charge pauses and overlapping imports (synthetic only)."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal
import unittest
from zoneinfo import ZoneInfo

from src.candidate.ev_charging.detection import Reading
from src.candidate.ev_charging.ledger import Entry, totals
from src.candidate.ev_charging.pricing import Tariff, quote
from src.candidate.ev_charging.report import Evidence, statement


T = datetime(2033, 5, 6, 12, tzinfo=UTC)
MIN = timedelta(minutes=1)
RATE = Tariff(T, Decimal(".30"))
HOME = Evidence(T + 5 * MIN, "home")
PARAMS = dict(capacity_kwh=40, efficiency=Decimal(".80"), tariffs=(RATE,))
ZONE = ZoneInfo("Europe/Paris")
IDLE = "not_in_charge"
RUN = "charge_in_progress"
PAUSE = "waiting_for_current_charge"
DONE = "charge_ended"


def cycle(minute, soc, charge, plug="plugged"):
    stamp = T + minute * MIN
    return Reading(stamp, stamp + timedelta(seconds=4), soc, plug, charge)


def analyse(rows, evidence=(HOME,), **overrides):
    args = PARAMS | dict(vehicle="a", zone=ZONE, target_soc=85,
                         as_of=rows[-1].received, readings=rows, evidence=evidence)
    return statement(**(args | overrides))


class FalseFullTests(unittest.TestCase):
    def test_fresh_peak_on_stop_never_counts_as_energy(self):
        rows = [cycle(0, 78, IDLE), cycle(5, 78, RUN), cycle(10, 79, RUN),
                cycle(15, 100, DONE), cycle(20, 79, IDLE, "unplugged")]
        for kw in (None, 11):
            with self.subTest(max_input_kw=kw):
                result = analyse(rows, max_input_kw=kw)
                self.assertEqual(len(result["history"]), 1)
                history = result["history"][0]
                self.assertEqual(history["end_soc"], 79)
                self.assertTrue(history["partial"])
                self.assertIsNone(result["totals"]["month"]["euros"])
                self.assertEqual(result["last_soc"], 79)
                self.assertEqual(result["state"], "unplugged")

    def test_live_peak_quarantined_even_across_a_missing_value(self):
        rows = [cycle(0, 50, IDLE), cycle(5, 50, RUN), cycle(10, None, RUN),
                cycle(15, 100, RUN)]
        result = analyse(rows)
        self.assertIsNone(result["live"])
        self.assertNotEqual(result["last_soc"], 100)
        self.assertEqual(result["state"], "conflict")
        self.assertEqual(result["anomalies"][-1]["reason"], "jump")

    def test_full_after_silence_needs_a_distinct_confirmation(self):
        peak = cycle(185, 100, IDLE, "unplugged")
        rows = [cycle(0, 55, IDLE, "unplugged"), peak, peak]
        suspect = analyse(rows, evidence=())
        self.assertEqual(suspect["last_soc"], 55)
        self.assertEqual(suspect["state"], "conflict")
        self.assertFalse(suspect["history"])
        for level in (54, 100):
            resumed = analyse(rows + [cycle(190, level, IDLE, "unplugged")], evidence=())
            self.assertEqual(resumed["last_soc"], level)
            self.assertFalse(resumed["history"])

    def test_first_full_sample_stays_unconfirmed_until_a_new_reading(self):
        rows = [cycle(0, 100, IDLE, "unplugged")]
        first = analyse(rows, evidence=())
        self.assertIsNone(first["last_soc"])
        self.assertEqual(first["anomalies"][0]["reason"], "unconfirmed_full")
        normal = analyse(rows + [cycle(5, 68, IDLE, "unplugged")], evidence=())
        self.assertEqual(normal["last_soc"], 68)
        self.assertEqual(normal["state"], "unplugged")

    def test_rounding_tolerance_does_not_accumulate(self):
        rows = [cycle(0, 40, IDLE), cycle(5, 40, RUN), cycle(6, 41, RUN), cycle(7, 42, RUN)]
        result = analyse(rows, max_input_kw=5)
        self.assertEqual(result["state"], "conflict")
        self.assertEqual(result["last_soc"], 41)
        self.assertEqual(result["history"][0]["reason"], "jump")

    def test_progressive_full_is_kept(self):
        rows = [cycle(0, 96, IDLE), cycle(5, 96, RUN), cycle(10, 98, RUN),
                cycle(15, 100, DONE)]
        result = analyse(rows)
        self.assertEqual(result["last_soc"], 100)
        self.assertEqual(result["totals"]["month"]["euros"], Decimal(".60"))


class PauseTests(unittest.TestCase):
    def setUp(self):
        self.rows = [cycle(0, 40, IDLE), cycle(5, 40, RUN), cycle(10, 42, PAUSE),
                     cycle(15, 42, RUN), cycle(20, 44, DONE)]

    def test_stable_pause_costs_one_session(self):
        result = analyse(self.rows)
        summary = result["totals"]["month"]
        self.assertEqual(summary["euros"], Decimal(".60"))
        self.assertEqual(summary["grid_kwh"], Decimal("2"))
        self.assertEqual(len(result["history"]), 1)
        self.assertEqual(result["history"][0]["start"], HOME.start)
        self.assertEqual(result["history"][0]["last"], T + 20 * MIN)
        self.assertIsNone(analyse(self.rows[:3])["live"])
        self.assertEqual(analyse(self.rows[:4])["live"]["quote"]["euros"], Decimal(".30"))

    def test_legacy_location_evidence_and_conflicting_replay(self):
        resumed = self.rows[3].source
        result = analyse(self.rows, evidence=(HOME, Evidence(resumed, "home")))
        self.assertEqual(result["totals"]["month"]["euros"], Decimal(".60"))
        self.assertEqual(result["history"][0]["resumed_at"], (resumed,))
        for other in (Evidence(resumed, "public"), Evidence(resumed, "home", receipt_eur=3)):
            with self.assertRaises(ValueError):
                analyse(self.rows, evidence=(HOME, other))

    def test_repeated_wait_and_tariff_change(self):
        rows = self.rows[:3] + [cycle(12, 42, PAUSE)] + self.rows[3:]
        result = analyse(rows, tariffs=(RATE, Tariff(T + 11 * MIN, Decimal(".40"))))
        self.assertEqual(result["totals"]["year"]["grid_kwh"], Decimal(2))
        self.assertIsNone(result["totals"]["year"]["euros"])

    def test_level_change_during_pause_is_not_counted(self):
        result = analyse(self.rows[:3] + [cycle(15, 45, PAUSE), cycle(20, 45, RUN),
                                          cycle(25, 47, DONE)])
        self.assertEqual(result["history"][0]["end_soc"], 42)
        self.assertTrue(result["history"][0]["partial"])
        self.assertLessEqual(sum(h["quote"]["grid_kwh"] for h in result["history"]), 2)

    def test_gap_between_wait_and_restart_is_not_a_continuous_charge(self):
        rows = self.rows[:3] + [cycle(45, 42, RUN), cycle(50, 44, DONE)]
        result = analyse(rows)
        self.assertEqual(result["totals"]["month"]["partial_count"], 2)
        self.assertIsNone(result["totals"]["month"]["euros"])

    def test_unplug_then_reconnect_is_two_sessions(self):
        rows = self.rows[:3] + [cycle(12, 42, IDLE, "unplugged")] + self.rows[3:]
        result = analyse(rows, evidence=(HOME, Evidence(T + 15 * MIN, "home")))
        self.assertEqual(result["totals"]["week"]["complete_count"], 2)
        self.assertEqual(result["totals"]["week"]["euros"], Decimal(".60"))


def entry(start, end, vehicle="a"):
    first, last = T + MIN * start, T + MIN * end
    amount = quote(start=first, end=last, start_soc=40, end_soc=44,
                   location="home", **PARAMS)
    return Entry(vehicle, first, last, "home", False, amount)


def summarize(*entries):
    return totals(entries, vehicle="a", at=T + 120 * MIN, zone=ZONE, period="month")


class OverlapTests(unittest.TestCase):
    def test_same_finish_and_partial_intersections_are_ambiguous(self):
        for other in (entry(5, 20), entry(5, 15), entry(5, 30)):
            with self.subTest(end=other.end), self.assertRaises(ValueError):
                summarize(other, entry(0, 20))

    def test_exact_duplicate_neighbors_and_distinct_vehicle(self):
        result = summarize(entry(0, 20), entry(0, 20), entry(5, 20, "b"), entry(20, 40))
        self.assertEqual(result["complete_count"], 2)
        self.assertEqual(result["euros"], Decimal("1.20"))
