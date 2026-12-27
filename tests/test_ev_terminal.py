"""Replay synthetic asynchronous Renault packets through the passive SQLite writer."""

import asyncio
from datetime import datetime, timedelta, UTC
from decimal import Decimal
from itertools import permutations
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from src.candidate.ev_charging.collector import Collector, policy
from src.candidate.ev_charging.history import History
from src.candidate.ev_charging.report import Evidence


T = datetime(2032, 4, 9, 12, 15, tzinfo=UTC)
SEC = timedelta(seconds=1)
MIN = 60 * SEC
MAPPING = {k: "sensor.demo_" + k for k in ("source", "soc", "plug", "charge", "remaining")}
SETTINGS = dict(capacity_kwh=40, efficiency_percent=80, target_soc=80,
                max_input_kw=11, price=0.3, since="2032-04-01")


def packet(stamp, level, charge, plug="plugged"):
    return [(k, v, stamp) for k, v in dict(source=stamp.isoformat(), soc=str(level),
                                          plug=plug, charge=charge).items()]


OPEN = (packet(T - 15*MIN, 40, "not_in_charge", "unplugged")
        + packet(T - 10*MIN, 40, "charge_in_progress")
        + packet(T - 5*MIN, 42, "charge_in_progress"))
END = {key: value for key, value, _ in packet(T, 44, "charge_ended", "unplugged")}
STOP = [("source", T.isoformat(), T), ("charge", "charge_ended", T)]
UNPLUG = ("plug", "unplugged", T + 9*SEC)
FINAL = ("soc", "44", T + 12*SEC)
CONFIRM = packet(T + 5*MIN, 44, "not_in_charge", "unplugged")


class TerminalTests(unittest.IsolatedAsyncioTestCase):
    async def stream(self, updates, *, batch=False, restart=False):
        with TemporaryDirectory() as directory:
            path = Path(directory) / "vehicle.db"
            now = T - 4*MIN
            options = policy(SETTINGS, "Europe/Paris")

            def runtime():
                return Collector(db_path=path, vehicle="demo", options=options, mapping=MAPPING,
                                 now=lambda: now, execute=asyncio.to_thread)

            # Explicit, synthetic home evidence. The collector never guesses a location.
            with History(path) as db:
                db.import_states(vehicle="demo", as_of=now, mapping=MAPPING, **options,
                                 states=[dict(entity_id=MAPPING[k], state=v, last_updated=t)
                                         for k, v, t in OPEN],
                                 evidence=(Evidence(T - 10*MIN, "home"),))
            c = runtime()
            await c.async_start()
            for field, value, now in updates:
                c.accept(MAPPING[field], value, now)
                if not batch:
                    await c.async_refresh()
                    self.assertFalse(c.error, c.fault)
                    if restart:
                        await c.async_stop()
                        c = runtime()
                        await c.async_start()
                        self.assertFalse(c.error, c.fault)
            now += MIN
            await c.async_refresh()
            self.assertFalse(c.error, c.fault)
            result = c.report
            await c.async_stop()
            return result

    def complete(self, report):
        self.assertFalse(report["deferred"])
        self.assertFalse(report["conflicts"])
        row, = report["history"]
        self.assertEqual((row["start_soc"], row["end_soc"], row["partial"]), ("40", "44", False))
        self.assertEqual(row["duration_seconds"], 600)
        self.assertEqual(row["end"], T.isoformat())
        month = report["totals"]["month"]
        self.assertEqual((month["complete_count"], month["grid_kwh"], month["euros"]),
                         (1, Decimal("2"), Decimal(".60")))
        return {k: v for k, v in row.items() if k != "changed"}

    async def test_terminal_permutations(self):
        for order in permutations(END):
            updates = [(key, END[key], T + i*SEC) for i, key in enumerate(order)]
            expected = self.complete(await self.stream(updates, batch=True))
            for restart in (False, True):
                with self.subTest(order=order, restart=restart):
                    actual = self.complete(await self.stream(updates, restart=restart))
                    self.assertEqual(actual, expected)

    async def test_level_after_stop_and_unplug_with_confirmation(self):
        updates = [*STOP, UNPLUG, FINAL, *CONFIRM]
        for mode in ({"batch": True}, {}, {"restart": True}):
            with self.subTest(mode=mode):
                self.complete(await self.stream(updates, **mode))

    async def test_unplug_never_extends_stop_grace_or_invents_a_level(self):
        for other in ([], [("soc", "44", T + 31*SEC)],
                      [("source", "unavailable", T + 11*SEC), FINAL],
                      [("plug", "plugged", T + 10*SEC), FINAL],
                      [("charge", "charge_in_progress", T + 11*SEC), FINAL],
                      [("source", FINAL[2].isoformat(), FINAL[2]), FINAL]):
            with self.subTest(other=other):
                result = await self.stream([*STOP, UNPLUG, *other, *CONFIRM], restart=True)
                row, = result["history"]
                self.assertEqual(row["reason"], "terminal_level_missing")
                self.assertTrue(row["partial"])
                self.assertIsNone(row["end_soc"])
                self.assertEqual(result["conflicts"], [row["reference"]])
                month = result["totals"]["month"]
                self.assertEqual((month["complete_count"], month["partial_count"]), (0, 1))
                self.assertIsNone(month["grid_kwh"])
                self.assertIsNone(month["euros"])

    async def test_unplug_and_trailing_level_share_a_terminal_window(self):
        for sec in (1, 8, 9, 12, 30):
            removal = ("plug", "unplugged", T + sec*SEC)
            level = ("soc", "44", T + 30*SEC)
            with self.subTest(sec=sec):
                self.complete(await self.stream([*STOP, removal, level, *CONFIRM], restart=True))
                expired = ("soc", "44", T + 31*SEC)
                result = await self.stream([*STOP, removal, expired, *CONFIRM])
                row, = result["history"]
                self.assertTrue(row["partial"])
                self.assertEqual(result["conflicts"], [row["reference"]])

    async def test_terminal_unplug_with_repeated_soc_and_charge_labels(self):
        updates = [*STOP, ("soc", "42", T), UNPLUG, ("charge", "not_in_charge", T + 10*SEC),
                   FINAL, *CONFIRM]
        self.complete(await self.stream(updates, restart=True))

    async def test_pending_conflict_expires_if_charge_never_arrives(self):
        stream = [(key, END[key], T + i*SEC)
                  for i, key in enumerate(("source", "plug", "soc"))]
        report = await self.stream(stream, restart=True)
        row, = report["history"]
        self.assertEqual((row["reason"], row["partial"]), ("conflict", True))
        self.assertFalse(report["deferred"])
        self.assertIsNone(report["totals"]["month"]["euros"])
