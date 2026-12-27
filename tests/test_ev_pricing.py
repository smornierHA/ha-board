"""Synthetic EV pricing contracts, independent of Home Assistant."""

import unittest
from dataclasses import FrozenInstanceError
from datetime import UTC, datetime, timedelta, timezone
from decimal import Decimal as D

from src.candidate.ev_charging.pricing import Quote, Tariff, euro, quote


START = datetime(2032, 4, 5, 9, tzinfo=UTC)
END = START + timedelta(hours=2)
BASE = Tariff(START, D("0.3125"))


def example(**changes):
    params = dict(start_soc=15, end_soc=D("42.5"), capacity_kwh=36, efficiency=D("0.9"),
                  location="home", start=START, end=END, tariffs=(BASE,))
    return quote(**(params | changes))


class PricingTests(unittest.TestCase):
    def test_fractional_soc_and_unrounded_cost(self):
        result = example()
        self.assertEqual(result, Quote(D("11"), D("9.9"), D("3.4375"),
                                       "estimated", "estimated", BASE))
        self.assertEqual(euro(result.euros * 4), D("13.75"))
        self.assertEqual(euro(D("1.005")), D("1.01"))

    def test_repeating_grid_value_keeps_half_cent(self):
        result = example(start_soc=0, end_soc=5, capacity_kwh=40, efficiency=D("0.6"),
                         tariffs=(Tariff(START, D("0.1515")),))
        self.assertEqual(result.euros, D("0.505"))
        self.assertEqual(euro(result.euros), D("0.51"))

    def test_grid_meter_already_includes_losses(self):
        result = example(metered_kwh=12)
        self.assertEqual(result, Quote(D(12), D("9.9"), D("3.75"), "meter", "meter", BASE))
        self.assertEqual(example(start_soc=None, metered_kwh=0).euros, D(0))

    def test_receipt_overrides_all_calculations(self):
        for location in ("home", "public", "unknown"):
            result = example(location=location, metered_kwh=12, receipt_eur=D("8.72"))
            self.assertEqual(result, Quote(D(12), D("9.9"), D("8.72"), "meter", "receipt", None))
        result = example(end_soc=None, receipt_eur=0)
        self.assertEqual(result, Quote(None, None, D(0), "unknown", "receipt", None))

    def test_public_and_unknown_locations_never_inherit_home_rate(self):
        for location in ("public", "unknown"):
            result = example(location=location)
            self.assertEqual(result, Quote(D(11), D("9.9"), None, "estimated", "unknown", None))

    def test_missing_is_distinct_from_zero(self):
        self.assertEqual(example(end_soc=None), Quote(None, None, None, "unknown", "unknown", None))
        self.assertEqual(example(end_soc=15).euros, 0)
        self.assertEqual(example(tariffs=(Tariff(START, 0),)).euros, 0)
        self.assertIsNone(example(tariffs=()).euros)
        self.assertIsNone(example(start=START - timedelta(seconds=1)).euros)

    def test_tariffs_use_absolute_instants_and_exclude_end(self):
        next_rate = Tariff(END.astimezone(timezone(timedelta(hours=3))), D("0.4"))
        rates = (next_rate, BASE, Tariff(START - timedelta(days=1), D("0.5")))
        before = example(tariffs=rates)
        self.assertEqual(before.tariff, BASE)
        self.assertEqual(example(tariffs=rates, start=END, end=END).tariff, next_rate)
        with self.assertRaises(FrozenInstanceError):
            before.tariff.eur_per_kwh = D("0.9")

    def test_no_invented_cost_during_tariff_transition(self):
        middle = START + timedelta(minutes=45)
        rates = (BASE, Tariff(middle, D("0.4")), Tariff(middle + timedelta(minutes=1), BASE.eur_per_kwh))
        result = example(tariffs=rates, metered_kwh=12)
        self.assertEqual(result, Quote(D(12), D("9.9"), None, "meter", "unknown", None))
        same = (BASE, Tariff(middle, BASE.eur_per_kwh))
        self.assertEqual(example(tariffs=same), example())

    def test_invalid_tariffs_and_ambiguous_instants(self):
        for value in (True, 0.1, D("-1"), D("NaN"), D("Infinity")):
            with self.subTest(value=value), self.assertRaises(ValueError):
                Tariff(START, value)
        with self.assertRaises(ValueError):
            Tariff(START.replace(tzinfo=None), 1)
        with self.assertRaises(ValueError):
            example(tariffs=(BASE, Tariff(START, 1)))

    def test_reject_invalid_measurements(self):
        for field, value in (("start_soc", -1), ("start_soc", 90), ("end_soc", 101),
                             ("capacity_kwh", 0), ("capacity_kwh", D("NaN")),
                             ("efficiency", 0), ("efficiency", D("1.01")),
                             ("metered_kwh", -2), ("metered_kwh", 1.5),
                             ("receipt_eur", False), ("receipt_eur", D("-Infinity")),
                             ("location", ""), ("start", START.replace(tzinfo=None)),
                             ("end", START - timedelta(minutes=1))):
            with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                example(**{field: value})
