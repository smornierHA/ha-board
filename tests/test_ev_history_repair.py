"""Partial starts and historical gaps through the packaged Maison API, offline."""

import asyncio
from datetime import datetime, timedelta, UTC
from importlib import import_module
import json
from pathlib import Path
import sys
import tempfile
from types import ModuleType, SimpleNamespace
import unittest

from scripts.build_ev_collector import members


T = datetime(2024, 6, 2, 12, 0, tzinfo=UTC)
MIN = timedelta(minutes=1)
SEC = timedelta(seconds=1)
MAPPING = {k: "sensor.demo_" + k for k in ("source", "soc", "plug", "charge", "remaining")}


class HistoryRepairTests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls):
        temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        package = ModuleType("ev_repair_fixture")
        package.__path__ = [str(Path(temp.name) / "custom_components/ev_collector")]
        for name, content in members(maison=True).items():
            file = Path(temp.name) / name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(content)
        sys.modules[package.__name__] = package
        cls.api = import_module("ev_repair_fixture.maison")
        cls.engine = import_module("ev_repair_fixture.ev_charging.collector")
        for name in tuple(sys.modules):
            if name.split(".")[0] == package.__name__:
                cls.addClassCleanup(sys.modules.pop, name, None)

    async def asyncSetUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.path = Path(temporary.name) / "demo.sqlite3"
        self.now = T
        self.hass = SimpleNamespace(data={"ev_collector": {}}, async_add_executor_job=asyncio.to_thread)
        await self.open()

    async def open(self):
        async def load():
            return None

        settings = dict(capacity_kwh=40, efficiency_percent=80, target_soc=80,
                        max_input_kw=11, price=0.3, since="2024-06-01")
        c = self.engine.Collector(db_path=self.path, vehicle="ev_demo", mapping=MAPPING,
                                  options=self.engine.policy(settings, "Europe/Paris"),
                                  now=lambda: self.now, execute=asyncio.to_thread)
        await self.api.async_prepare(self.hass, c, store=SimpleNamespace(async_load=load))
        await c.async_start()
        self.addAsyncCleanup(c.async_stop)
        self.c = self.hass.data["ev_collector"]["demo"] = c
        self.assertFalse(c.error)

    def packet(self, minute, level, state, cable="plugged"):
        time = T + MIN * minute
        for field, value in dict(source=time.isoformat(), soc=str(level), charge=state,
                                 plug=cable).items():
            self.c.accept(MAPPING[field], value, time)

    async def request(self, command="view", **kw):
        msg = dict(type="ev_collector/" + command, entry_id="demo", **kw)
        return await self.api.async_request(self.hass, msg)

    async def first_charge(self):
        self.packet(-900, 74, "not_in_charge", "unplugged")
        self.packet(-15, 74, "charge_in_progress")
        self.packet(-10, 76, "charge_in_progress")
        self.packet(-5, 78, "charge_in_progress")
        self.packet(-1, 80, "charge_ended")
        await self.c.async_refresh()
        row, = (await self.request())["report"]["history"]
        self.assertTrue(row["partial"])
        return row

    async def test_first_recent_sample_charging_keeps_original_after_confirmation_and_replay(self):
        old = await self.first_charge()
        self.assertTrue(old["start_unconfirmed"])
        self.assertEqual(old["first_observed"], (T - 15*MIN).isoformat())
        self.assertIsNone(self.c.report["totals"]["month"]["euros"])
        ref = old["reference"]
        fields = dict(start=(T - 18*MIN).isoformat(), end=old["end"], start_soc=74,
                      end_soc=80, partial=False, location="home")
        reply = await self.request("session", operation="edit", reference=ref,
                                   expected_revision=1, fields=fields)
        updated, = reply["report"]["history"]
        self.assertTrue(updated["start_confirmed"])
        self.assertFalse(updated["start_unconfirmed"])
        self.assertFalse(updated["partial"])
        self.assertEqual(updated["original"]["start"], old["start"])
        self.assertEqual(updated["original"]["start_soc"], 74)
        self.assertEqual(updated["duration_seconds"], 17*60)
        self.assertEqual(reply["report"]["totals"]["month"]["euros"], .9)
        self.assertEqual(updated["quote"]["energy_source"], "estimated")
        await self.c.async_stop()
        await self.open()
        again = await self.request()
        self.assertEqual(again["report"]["history"], [updated])
        self.assertEqual(again["report"]["conflicts"], [])
        revised = await self.request("session", operation="edit", reference=ref,
                                     expected_revision=2, fields={"metered_kwh": 3.2})
        self.assertEqual(revised["report"]["history"][0]["original"], updated["original"])
        self.assertEqual(revised["report"]["totals"]["month"]["euros"], .96)
        with self.api.History(self.path) as db:
            audit = db.audit("ev_demo", ref)
        self.assertEqual([x["operation"] for x in audit], ["import", "edit", "edit"])
        self.assertTrue(audit[0]["partial"])
        self.assertEqual(audit[0]["start"], old["start"])

    async def test_cannot_infer_start_or_validate_a_contradictory_origin(self):
        old = await self.first_charge()
        fields = dict(start=old["start"], end=old["end"], start_soc=74, partial=False)
        for changes in (dict(partial=False), dict(partial=False, start_soc=74),
                        fields | {"start_soc": None}, fields | {"start_soc": 73},
                        fields | {"start_soc": 75}, fields | {"start": (T - 12*MIN).isoformat()},
                        fields | {"start": (T - 16*MIN).isoformat(), "start_soc": 3},
                        fields | {"end_soc": None, "receipt_eur": 1.5}):
            with self.subTest(changes=changes):
                with self.assertRaises(ValueError):
                    await self.request("session", operation="edit", reference=old["reference"],
                                       expected_revision=1, fields=changes)
        self.assertEqual((await self.request())["report"]["history"], [old])
        # Confirming the observed time and percentage explicitly is allowed.
        saved = await self.request("session", operation="edit", reference=old["reference"],
                                   expected_revision=1, fields=fields)
        self.assertTrue(saved["report"]["history"][0]["start_confirmed"])

    async def test_legacy_partial_import_can_be_confirmed_without_rewriting_original(self):
        old = await self.first_charge()
        await self.c.async_stop()
        # A synthetic 0.4.0 document, without the four optional metadata keys.
        with self.api.History(self.path) as db:
            initial, = db.audit("ev_demo", old["reference"])
            for key in ("first_observed", "start_confirmed", "start_unconfirmed", "max_input_kw"):
                del initial[key]
            with db.db:
                db.db.execute("UPDATE ev_revisions SET document=? WHERE revision=1",
                              (json.dumps(initial),))
        await self.open()
        view = (await self.request())["report"]["history"][0]
        self.assertTrue(view["start_unconfirmed"])
        self.assertEqual(view["first_observed"], old["start"])
        saved = await self.request("session", operation="edit", reference=old["reference"],
                                   expected_revision=1, fields=dict(start=old["start"], end=old["end"],
                                                                    start_soc=74, partial=False))
        self.assertTrue(saved["report"]["history"][0]["start_confirmed"])
        with self.api.History(self.path) as db:
            self.assertEqual(db.audit("ev_demo", old["reference"])[0], initial)

    async def missing_end(self):
        self.packet(-20, 40, "not_in_charge", "unplugged")
        self.packet(-15, 40, "charge_in_progress")
        self.packet(-10, 42, "charge_in_progress")
        stop = T - 5*MIN
        self.c.accept(MAPPING["source"], stop.isoformat(), stop)
        self.c.accept(MAPPING["charge"], "charge_ended", stop)
        self.c.accept(MAPPING["plug"], "unplugged", stop + 9*SEC)
        await self.c.async_refresh()
        row, = self.c.report["history"]
        self.assertEqual(row["reason"], "terminal_level_missing")
        self.assertEqual(self.c.report["conflicts"], [row["reference"]])
        self.packet(0, 42, "not_in_charge", "unplugged")
        self.packet(5, 42, "charge_in_progress")
        self.packet(10, 44, "charge_in_progress")
        self.now += 11*MIN
        await self.c.async_refresh()

    async def test_old_missing_end_keeps_warning_without_blocking_a_new_charge(self):
        await self.missing_end()
        result = await self.request()
        diag = result["diagnostics"]
        self.assertTrue(diag["history_incomplete"])
        self.assertEqual(diag["terminal_missing"], 1)
        self.assertTrue(diag["data_available"])
        self.assertEqual(diag["health"], "listening")
        start = result["report"]["live"]["start"]
        placed = await self.request("place", start=start, location="home")
        self.assertEqual(placed["report"]["live"]["quote"]["euros"], .3)
        await self.c.async_stop()
        await self.open()
        self.assertEqual(self.c.report["live"]["location"], "home")
        self.assertEqual(self.c.health, "listening")
        self.packet(15, 46, "charge_ended")
        self.now += 5*MIN
        await self.c.async_refresh()
        final = (await self.request())["report"]
        self.assertEqual(len(final["history"]), 2)
        self.assertIsNone(final["history"][0]["end_soc"])
        self.assertTrue(final["history"][0]["partial"])
        month = final["totals"]["month"]
        self.assertEqual((month["complete_count"], month["partial_count"], month["euros"]), (1, 1, .6))

    async def test_delayed_session_can_be_confirmed_by_exact_reference(self):
        await self.missing_end()
        start = self.c.report["live"]["start"].isoformat()
        self.now += 15*MIN
        await self.c.async_tick()
        self.assertFalse(self.c.data_available)
        self.assertEqual(self.c.health, "stale")
        with self.assertRaises(self.api.Conflict):
            await self.request("place", start=T.isoformat(), location="public")
        await self.request("place", start=start, location="public")
        self.assertEqual(self.c.report["live"]["location"], "public")

    async def test_actual_overlap_with_live_interval_still_blocks_confirmation(self):
        await self.request("session", operation="add", fields=dict(
            start=(T - 7*MIN).isoformat(), end=(T - 2*MIN).isoformat(),
            start_soc=40, end_soc=42, location="home"))
        self.packet(-10, 40, "not_in_charge", "unplugged")
        self.packet(-5, 40, "charge_in_progress")
        self.packet(0, 42, "charge_in_progress")
        await self.c.async_refresh()
        self.assertTrue(self.c.report["live_conflict"])
        self.assertEqual(self.c.health, "review")
        with self.assertRaises(self.api.Conflict):
            await self.request("place", start=(T - 5*MIN).isoformat(), location="home")
