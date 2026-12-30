"""Calendar, deduplication and coverage checks on fictional sessions."""

import unittest
from dataclasses import replace
from datetime import UTC, datetime, timedelta
from decimal import Decimal as D
from zoneinfo import ZoneInfo

from src.candidate.ev_charging.ledger import Entry, totals
from src.candidate.ev_charging.pricing import Tariff, euro, quote


ZONE = ZoneInfo("Europe/Brussels")
MONDAY = datetime(2032, 4, 5, tzinfo=ZONE)
NOW = MONDAY + timedelta(days=1)
HOUR = timedelta(hours=1)
RATE = Tariff(datetime(2030, 1, 1, tzinfo=UTC), D("0.3125"))


def session(end=NOW, location="home", **changes):
    params = dict(start_soc=15, end_soc=D("42.5"), capacity_kwh=36, efficiency=D("0.9"),
                  start=end - HOUR, end=end, location=location, tariffs=(RATE,))
    return Entry("demo", end - HOUR, end, location, False, quote(**(params | changes)))


def report(*entries, **options):
    params = dict(vehicle="demo", at=NOW, zone=ZONE, period="week", distance_km=250)
    return totals(entries, **(params | options))


class LedgerTests(unittest.TestCase):
    def test_allocate_on_local_finish_and_exclude_future(self):
        sessions = [
            session(MONDAY - HOUR), session(MONDAY), session(NOW + HOUR), session(NOW),
            session(MONDAY.replace(month=3)), session(MONDAY.replace(year=2031)),
        ]
        for period, count in (("week", 2), ("month", 3), ("year", 4)):
            self.assertEqual(report(*sessions, period=period)["complete_count"], count)

    def test_duplicate_replay_same_instant_another_zone_and_vehicle(self):
        source = session()
        replay = replace(source, start=source.start.astimezone(ZONE))
        other = replace(source, vehicle="second")
        self.assertEqual(report(source, replay, other), report(source))
        with self.assertRaises(ValueError):
            report(source, replace(replay, partial=True))

    def test_two_distinct_instants_in_same_clock_hour(self):
        local = datetime(2032, 10, 31, 2, 15, tzinfo=ZONE)
        first = local.replace(fold=0)
        second = local.replace(fold=1)
        a = replace(session(), start=first, end=first)
        b = replace(session(), start=second, end=second)
        self.assertEqual(report(a, b, at=second)["complete_count"], 2)
        self.assertEqual(report(a, b, at=first)["complete_count"], 1)

    def test_split_cost_and_energy_sources(self):
        data = report(session(), session(NOW - HOUR, metered_kwh=12),
                      session(MONDAY, "public", receipt_eur=3, metered_kwh=8))
        self.assertEqual(data["euros_by_source"],
                         {"receipt": D(3), "meter": D("3.75"), "estimated": D("3.4375")})
        self.assertEqual(data["grid_kwh_by_source"], {"meter": D(20), "estimated": D(11)})
        self.assertEqual(data["by_location"]["home"]["euros"], D("7.1875"))
        self.assertEqual(data["by_location"]["public"]["grid_kwh"], D(8))
        self.assertIsNone(data["by_location"]["unknown"]["euros"])
        self.assertEqual(data["eur_per_100km"], D("4.075"))
        self.assertEqual(euro(data["euros"]), D("10.19"))

    def test_missing_cost_does_not_hide_known_energy(self):
        data = report(session(), session(MONDAY, "unknown"))
        self.assertIsNone(data["euros"])
        self.assertEqual(data["missing_euros_count"], 1)
        self.assertEqual(data["euros_by_source"], {"estimated": D("3.4375")})
        self.assertEqual(data["grid_kwh"], D(22))
        self.assertIsNone(data["eur_per_100km"])

    def test_receipt_without_energy_preserves_zero_cost(self):
        data = report(session(location="public", receipt_eur=0, start_soc=None))
        self.assertEqual(data["euros"], 0)
        self.assertEqual(data["missing_kwh_count"], 1)
        self.assertIsNone(data["grid_kwh"])

    def test_partial_session_counted_but_not_summed(self):
        partial = replace(session(MONDAY), partial=True)
        data = report(session(), partial)
        self.assertEqual(data["partial_count"], 1)
        self.assertEqual(data["complete_count"], 1)
        self.assertEqual(data["euros"], D("3.4375"))
        self.assertEqual(data["grid_kwh"], 11)
        self.assertIsNone(data["eur_per_100km"])
        self.assertIsNone(report(partial)["euros"])

    def test_empty_or_missing_distance(self):
        source = session()
        self.assertIsNone(report()["grid_kwh"])
        self.assertIsNone(report(source, distance_km=None)["eur_per_100km"])
        self.assertIsNone(report(source, distance_km=0)["eur_per_100km"])

    def test_invalid_inputs(self):
        with self.assertRaises(ValueError):
            report(period="day")
        with self.assertRaises(ValueError):
            report(at=NOW.replace(tzinfo=None))
        with self.assertRaises(ValueError):
            replace(session(), location="public")
        with self.assertRaises(ValueError):
            replace(session(), start=NOW + HOUR)
