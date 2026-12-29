"""Isolated lifecycle, fault injection, real on-disk recovery and deterministic builds."""

import ast
import asyncio
from datetime import datetime, timedelta, UTC
from decimal import Decimal
import json
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest
import zipfile

from scripts.build_ev_collector import build, members
from src.candidate.ev_charging.collector import (
    Collector, MAX_BUFFER, MAX_RECOVERY, policy, projected_state,
)
from src.candidate.ev_charging.history import History


T = datetime(2032, 4, 9, 12, tzinfo=UTC)
MIN = timedelta(minutes=1)
SEC = timedelta(seconds=1)
MAPPING = {k: "sensor.demo_" + k for k in ("source", "soc", "plug", "charge", "remaining")}
SETTINGS = dict(capacity_kwh=40, efficiency_percent=80, target_soc=80,
                max_input_kw=11, price=0.3, since="2032-04-01")


def packet(minute, level, state, cable="plugged"):
    stamp = T + MIN * minute
    fields = dict(source=stamp.isoformat(), soc=str(level), charge=state, plug=cable)
    return [(MAPPING[k], v, stamp + SEC * 2) for k, v in fields.items()]


IDLE = packet(0, 40, "not_in_charge", "unplugged")
START = packet(5, 40, "charge_in_progress")
MIDDLE = packet(10, 42, "charge_in_progress")
END = packet(15, 44, "charge_ended")


class CollectorTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.db = Path(tmp.name) / "private" / "test.sqlite3"
        self.now = T + 3 * SEC
        self.executions = 0

    async def execute(self, fn, *args):
        self.executions += 1
        return await asyncio.to_thread(fn, *args)

    def runtime(self, **kwargs):
        config = dict(vehicle="demo", db_path=self.db, mapping=MAPPING, now=lambda: self.now,
                      execute=self.execute, options=policy(SETTINGS, "Europe/Paris"))
        return Collector(**(config | kwargs))

    def emit(self, c, *rows):
        for row in rows:
            c.accept(*row)

    async def test_passive_lifecycle_staleness_and_reconnect(self):
        c = self.runtime()
        changes = []
        c.subscribe(lambda: changes.append(c.health))
        self.emit(c, *IDLE)
        await c.async_start()
        self.assertEqual(c.health, "listening")
        self.assertEqual(c.report["state"], "unplugged")
        self.assertEqual(self.db.stat().st_mode & 0o777, 0o600)
        self.assertEqual(self.db.parent.stat().st_mode & 0o777, 0o700)
        count = self.executions
        await c.async_tick()
        self.assertEqual(self.executions, count)
        self.now += MIN * 5
        self.emit(c, *START)
        await c.async_tick()
        self.assertIsNotNone(c.report["live"])
        self.now += MIN * 10
        await c.async_tick()
        self.assertEqual(c.health, "stale")
        self.assertTrue(c.report["live"]["provisional"])
        self.now += MIN
        c.accept(MAPPING["source"], "unavailable", self.now)
        await c.async_refresh()
        self.assertEqual(c.health, "unavailable")
        self.now += MIN * 4
        self.emit(c, *packet(20, 42, "charge_in_progress"))
        await c.async_refresh()
        self.assertTrue(c.report["live"]["partial"])
        self.assertEqual(c.health, "listening")
        self.assertEqual(changes, ["listening", "listening", "stale", "unavailable", "listening"])
        await c.async_stop()
        count = self.executions
        await c.async_refresh()
        self.assertEqual(self.executions, count)

    async def test_source_only_recovery_is_incomplete_even_after_restart(self):
        c = self.runtime()
        self.emit(c, *IDLE)
        await c.async_start()
        self.now += MIN
        c.accept(MAPPING["source"], "unavailable", self.now)
        await c.async_refresh()
        self.assertEqual(c.health, "unavailable")
        self.now += MIN
        c.accept(MAPPING["source"], self.now.isoformat(), self.now)
        await c.async_refresh()
        self.assertEqual(c.report["state"], "unknown")
        self.assertEqual(c.health, "incomplete")
        self.assertTrue(c.active)
        self.assertFalse(c.data_available)
        self.assertEqual(c.missing_fields, ["soc", "plug", "charge"])
        await c.async_stop()
        self.assertFalse(c.active)
        self.assertEqual(c.health, "stopped")
        c = self.runtime()
        await c.async_start()
        self.assertEqual(c.health, "incomplete")
        self.assertEqual(c.stored_events, 6)
        for field, value, missing in (("soc", "0", ["plug", "charge"]),
                                      ("charge", "not_in_charge", ["plug"]),
                                      ("plug", "unplugged", [])):
            self.now += SEC
            c.accept(MAPPING[field], value, self.now)
            await c.async_refresh()
            self.assertEqual(c.missing_fields, missing)
            self.assertEqual(c.data_available, not missing)
            self.assertEqual(c.health, "incomplete" if missing else "listening")
        self.assertEqual(c.stored_events, 9)
        self.assertEqual(c.report["last_soc"], 0)

    async def test_repeated_source_timestamp_cannot_restore_previous_packet(self):
        c = self.runtime()
        self.now = T + 6 * MIN
        self.emit(c, *IDLE, *START)
        await c.async_start()
        self.assertIsNotNone(c.report["live"])
        c.accept(MAPPING["source"], "unavailable", self.now)
        await c.async_refresh()
        self.now += MIN
        c.accept(MAPPING["source"], (T + 5 * MIN).isoformat(), self.now)
        await c.async_refresh()
        for _ in range(2):
            self.assertEqual(c.health, "incomplete")
            self.assertEqual(c.missing_fields, ["soc", "plug", "charge"])
            self.assertIsNone(c.report["live"])
            await c.async_stop()
            c = self.runtime()
            await c.async_start()
        self.now += 3 * MIN + 3 * SEC
        self.emit(c, *MIDDLE)
        await c.async_refresh()
        self.assertEqual(c.health, "listening")
        self.assertTrue(c.data_available)

    async def test_health_needs_plug_and_charge_but_not_remaining_time(self):
        c = self.runtime()
        self.emit(c, *IDLE)
        c.accept(MAPPING["remaining"], "unavailable", self.now)
        await c.async_start()
        self.assertEqual(c.health, "listening")
        self.assertTrue(c.data_available)
        for field in ("plug", "charge"):
            with self.subTest(field=field):
                self.now += MIN
                c.accept(MAPPING[field], "unknown", self.now)
                await c.async_refresh()
                self.assertEqual(c.health, "incomplete")
                self.assertFalse(c.data_available)
                self.assertEqual(c.missing_fields, [field])
                self.now += MIN
                self.emit(c, *packet((self.now - T) // MIN, 40, "not_in_charge", "unplugged"))
                await c.async_refresh()
                self.assertEqual(c.health, "listening")
                c.mark_restored(MAPPING[field])
                self.assertEqual(c.health, "incomplete")
                self.assertFalse(c.data_available)
                self.now += MIN
                self.emit(c, *packet((self.now - T) // MIN, 40, "not_in_charge", "unplugged"))
                await c.async_refresh()
                self.assertTrue(c.data_available)
        self.now += 10 * MIN
        await c.async_tick()
        self.assertEqual(c.health, "stale")
        self.assertFalse(c.data_available)
        self.assertTrue(c.active)

    async def test_redacted_diagnostics_persistent_event_count_skips_duplicate_replay(self):
        from runpy import run_path
        path = Path(__file__).resolve().parents[1] / "src/candidate/ev_collector/diagnostics.py"
        async_get_config_entry_diagnostics = run_path(str(path))["async_get_config_entry_diagnostics"]

        c = self.runtime()
        self.now = T + 17 * MIN
        self.emit(c, *IDLE, *START, *MIDDLE, *END)
        await c.async_start()
        expected = 16
        for _ in range(2):
            snapshot = await async_get_config_entry_diagnostics(None, SimpleNamespace(runtime_data=c))
            self.assertEqual(snapshot["stored_events"], expected)
            self.assertEqual((snapshot["sessions"], snapshot["partial_sessions"]), (1, 0))
            self.assertTrue(snapshot["active"] and snapshot["data_available"])
            self.assertEqual(snapshot["missing_fields"], [])
            self.assertEqual(snapshot["conflicts"], 0)
            for value in ("sensor.", "demo", "2032-", "Europe/", "0.3", "sqlite", "charge_ended"):
                self.assertNotIn(value, json.dumps(snapshot))
            await c.async_stop()
            c = self.runtime()
            self.emit(c, *END)
            await c.async_start()

    async def test_restart_after_eight_seconds_with_final_soc_at_nine(self):
        c = self.runtime()
        self.now = T + 15 * MIN + 10 * SEC
        terminal = [row for row in END if row[0] != MAPPING["soc"]]
        self.emit(c, *IDLE, *START, *MIDDLE, *terminal)
        await c.async_start()
        self.assertEqual(c.health, "consolidating")
        await c.async_stop()
        restored = self.runtime()
        self.now += SEC
        restored.accept(MAPPING["soc"], "44", self.now)
        await restored.async_start()
        self.now += 30 * SEC
        await restored.async_tick()
        [session] = restored.report["history"]
        self.assertEqual(session["end_soc"], "44")
        self.assertEqual(session["quote"]["grid_kwh"], "2")
        self.assertIsNone(session["quote"]["euros"])  # no home evidence
        with History(self.db) as db:
            db.revise("demo", session["reference"], session["revision"], "edit", location="home")
        await restored.async_refresh()
        self.assertEqual(restored.report["totals"]["month"]["euros"], Decimal(".60"))

    async def test_boot_placeholder_does_not_replace_a_real_terminal_frame(self):
        c = self.runtime()
        self.now = T + 15 * MIN + 5 * SEC
        terminal = [row for row in END if row[0] != MAPPING["soc"]]
        self.emit(c, *IDLE, *START, *MIDDLE, *terminal)
        await c.async_start()
        await c.async_stop()
        c = self.runtime()
        placeholder = SimpleNamespace(state="unavailable", attributes={"restored": True})
        for entity in MAPPING.values():
            self.assertIsNone(projected_state(MAPPING, entity, placeholder))
            c.mark_restored(entity)
        await c.async_start()
        self.assertEqual(c.health, "unavailable")
        self.now = T + 15 * MIN + 11 * SEC
        c.accept(MAPPING["soc"], "44", self.now)
        await c.async_refresh()
        self.assertEqual(c.health, "unavailable")
        self.assertIsNone(c.report["live"])
        self.assertEqual(c.report["history"][0]["end_soc"], "44")
        self.now += MIN * 5
        self.emit(c, *packet(20, 44, "charge_ended"))
        await c.async_refresh()
        self.assertEqual(c.health, "listening")
        self.assertEqual(len(c.report["history"]), 1)

    async def test_late_restore_invalidates_live_before_the_next_timer(self):
        c = self.runtime()
        self.now += MIN * 6
        self.emit(c, *IDLE, *START)
        await c.async_start()
        self.assertIsNotNone(c.report["live"])
        callbacks = []
        c.subscribe(lambda: callbacks.append(c.health))
        c.mark_restored(MAPPING["source"])
        self.assertEqual(callbacks, ["unavailable"])
        self.assertIsNone(c.report["live"])
        self.assertFalse(c.pending)

    async def test_recorder_stripped_boot_flags_do_not_corrupt_a_third_start(self):
        c = self.runtime()
        self.now = T + 15 * MIN + 5 * SEC
        self.emit(c, *IDLE, *START, *MIDDLE, *(row for row in END if row[0] != MAPPING["soc"]))
        await c.async_start()
        await c.async_stop()
        c = self.runtime()
        placeholders = [(value, "unavailable", self.now) for value in MAPPING.values()]
        for entity, _, stamp in placeholders:
            c.mark_restored(entity, stamp)
        await c.async_start()
        self.now += SEC * 6
        c.accept(MAPPING["soc"], "44", self.now)
        await c.async_refresh()
        await c.async_stop()

        async def recover(*_):
            return placeholders + [(MAPPING["source"], "unavailable", self.now)]

        c = self.runtime(recover=recover)
        self.now += SEC
        await c.async_start()
        self.assertFalse(c.report["conflicts"])
        self.assertEqual(c.report["history"][0]["end_soc"], "44")
        # A distinct genuine outage is retained.
        with History(self.db) as db:
            rows = db.db.execute("SELECT field FROM ev_events WHERE value IS NULL").fetchall()
            self.assertEqual([x["field"] for x in rows], ["source"])

    async def test_recorder_overlap_and_duplicate_startup_snapshots(self):
        c = self.runtime()
        self.now = T + 6 * MIN
        self.emit(c, *IDLE, *START)
        await c.async_start()
        await c.async_stop()
        calls = []

        async def recover(start, end):
            calls.append((start, end))
            return START + MIDDLE + END + [("sensor.unrelated", "do-not-store", T)]

        self.now = T + 17 * MIN
        for _ in range(2):
            c = self.runtime(recover=recover)
            self.emit(c, *END)
            await c.async_start()
            [row] = c.report["history"]
            self.assertEqual(c.recovery, "replayed")
            self.assertFalse(row["partial"])
            self.assertEqual(row["duration_seconds"], 600)
            self.assertEqual(row["revision"], 1)
            self.assertEqual(c.report["conflicts"], [])
            await c.async_stop()
        self.assertEqual(calls[0], (T + 4 * MIN, self.now))
        with History(self.db) as db:
            self.assertEqual(db.db.execute("SELECT COUNT(*) FROM ev_events").fetchone()[0], 16)
        contents = self.db.read_bytes()
        self.assertNotIn(b"do-not-store", contents)
        self.assertNotIn(b"sensor.demo", contents)

    async def test_lost_recorder_does_not_block_realtime_or_make_complete_bill(self):
        c = self.runtime()
        self.now = T + 6 * MIN
        self.emit(c, *IDLE, *START)
        await c.async_start()
        await c.async_stop()

        async def broken(*args):
            raise RuntimeError("sensitive source unavailable")

        self.now = T + 18 * MIN
        c = self.runtime(recover=broken)
        self.emit(c, *END)
        await c.async_start()
        self.assertEqual(c.recovery, "failed")
        self.assertEqual(c.health, "review")
        self.assertEqual(c.report["totals"]["month"]["complete_count"], 0)
        self.assertEqual(c.report["state"], "idle")
        self.assertNotIn("sensitive source", repr(c.report))
        self.assertFalse(c.error)

    async def test_transient_recorder_failure_keeps_cursor_and_raw_events_until_replay(self):
        c = self.runtime()
        self.now = T + 6 * MIN
        self.emit(c, *IDLE, *START)
        await c.async_start()
        await c.async_stop()
        calls = []

        async def transient(start, end):
            calls.append((start, end))
            if len(calls) == 1:
                raise TimeoutError
            return START + MIDDLE + END

        self.now = T + 17 * MIN
        c = self.runtime(recover=transient)
        self.emit(c, *END)
        await c.async_start()
        self.assertEqual(c.health, "review")
        self.assertFalse(c.report["history"])  # Do not freeze START as partial.
        with History(self.db) as db:
            self.assertEqual(db.db.execute("SELECT COUNT(*) FROM ev_events").fetchone()[0], 12)
        for i in range(1, 4):
            self.now += SEC
            c.accept(MAPPING["remaining"], str(i), self.now)
            await c.async_refresh()
            await c.async_tick()
        self.assertEqual(len(calls), 1)
        self.now += 27 * SEC
        await c.async_tick()
        self.assertEqual([x[0] for x in calls], [T + 4 * MIN] * 2)
        self.assertEqual(c.recovery, "replayed")
        self.assertEqual(c.health, "listening")
        [session] = c.report["history"]
        self.assertFalse(session["partial"])
        self.assertEqual(session["quote"]["grid_kwh"], "2")
        self.assertEqual(session["end_soc"], "44")
        self.assertEqual(c.report["conflicts"], [])

    async def test_restart_while_recorder_retries_keeps_terminal_and_cursor(self):
        self.now = T + 6 * MIN
        c = self.runtime()
        self.emit(c, *IDLE, *START)
        await c.async_start()
        await c.async_stop()

        async def broken(*args):
            raise TimeoutError

        self.now = T + 17 * MIN
        c = self.runtime(recover=broken)
        self.emit(c, *END)
        await c.async_start()
        await c.async_stop()

        async def recovered(start, end):
            self.assertEqual(start, T + 4 * MIN)
            return MIDDLE  # END survived in SQLite even without Recorder.

        self.now += 5 * SEC
        c = self.runtime(recover=recovered)
        await c.async_start()
        [session] = c.report["history"]
        self.assertEqual((session["end_soc"], session["partial"]), ("44", False))
        self.assertEqual(c.report["conflicts"], [])

    async def test_permanent_recorder_failure_has_bounded_backoff_and_resumes_import(self):
        self.now = T + 6 * MIN
        c = self.runtime()
        self.emit(c, *IDLE, *START)
        await c.async_start()
        await c.async_stop()
        calls = []

        async def broken(start, end):
            calls.append(start)
            raise TimeoutError

        self.now = T + 17 * MIN
        c = self.runtime(recover=broken)
        self.emit(c, *MIDDLE, *END)
        await c.async_start()
        for attempts in (2, 2, 3, 3, 3):
            self.now += 30 * SEC
            await c.async_tick()
            self.assertEqual(len(calls), attempts)
        self.assertEqual((c.health, c.recovery), ("review", "failed"))
        [session] = c.report["history"]
        self.assertEqual((session["end_soc"], session["partial"]), ("44", False))

    async def test_recovery_window_is_bounded_and_signalled(self):
        c = self.runtime()
        self.emit(c, *IDLE)
        await c.async_start()
        await c.async_stop()
        self.now += 8 * MAX_RECOVERY

        async def bounded(start, end):
            self.assertEqual(end - start, MAX_RECOVERY)
            return []

        c = self.runtime(recover=bounded)
        await c.async_start()
        self.assertEqual((c.recovery, c.health), ("limited", "review"))

    async def test_failure_retains_the_batch_then_retries_on_timer(self):
        fail = False

        async def writer(fn, *args):
            if fail:
                raise sqlite3.OperationalError("sensitive db path")
            return await self.execute(fn, *args)

        c = self.runtime(execute=writer)
        self.emit(c, *IDLE)
        await c.async_start()
        self.emit(c, *START, *MIDDLE)
        self.now += 11 * MIN
        fail = True
        await c.async_refresh()
        self.assertEqual(c.health, "error")
        self.assertEqual(c.fault, "OperationalError")
        self.assertTrue(c.pending)
        fail = False
        self.emit(c, *END)
        self.now += 5 * MIN
        await c.async_tick()
        self.assertFalse(c.pending)
        self.assertFalse(c.error)
        self.assertEqual(c.report["totals"]["month"]["complete_count"], 1)

    async def test_events_during_background_write_and_stop_are_serialized(self):
        entered, release = asyncio.Event(), asyncio.Event()

        async def writer(fn, *args):
            if fn.__name__ == "_persist" and not release.is_set():
                entered.set()
                await release.wait()
            return await self.execute(fn, *args)

        c = self.runtime(execute=writer)
        self.emit(c, *IDLE, *START)
        self.now += MIN * 6
        first = asyncio.create_task(c.async_start())
        await asyncio.wait_for(entered.wait(), 2)
        self.emit(c, *MIDDLE, *END)
        self.now += MIN * 11
        stop = asyncio.create_task(c.async_stop())
        release.set()
        await asyncio.gather(first, stop)
        self.assertFalse(c.pending)
        c = self.runtime()
        await c.async_start()
        self.assertEqual(c.report["totals"]["month"]["complete_count"], 1)

    async def test_invalid_sensor_value_does_not_poison_future_writes(self):
        c = self.runtime()
        self.emit(c, *IDLE)
        c.accept(MAPPING["soc"], "not-a-number", self.now)
        await c.async_start()
        self.assertEqual(c.health, "unavailable")
        self.assertEqual(c.invalid, 1)
        self.now += MIN * 5
        self.emit(c, *START)
        await c.async_refresh()
        self.assertFalse(c.error)
        self.assertEqual(c.report["last_soc"], 40)

    async def test_overflow_is_bounded_and_visible(self):
        c = self.runtime()
        for index in range(MAX_BUFFER + 3):
            c.accept(MAPPING["soc"], "20", T + timedelta(microseconds=index))
        await c.async_start()
        self.assertEqual((c.dropped, c.health), (3, "review"))

    async def test_no_following_private_storage_symlink(self):
        self.db.parent.symlink_to(self.db.parent.parent, target_is_directory=True)
        c = self.runtime()
        await c.async_start()
        self.assertTrue(c.error)
        self.assertFalse(self.db.exists())


class PackageTests(unittest.TestCase):
    def test_artifact_is_reproducible_passive_and_self_contained(self):
        with TemporaryDirectory() as temp:
            path = Path(temp)
            digests = [build(path / f"{n}.zip") for n in range(2)]
            self.assertEqual(*digests)
            with self.assertRaises(FileExistsError):
                build(path / "0.zip")
            with zipfile.ZipFile(path / "0.zip") as archive:
                manifest = json.loads(archive.read("custom_components/ev_collector/manifest.json"))
                self.assertEqual(manifest["version"], "0.5.0")
                self.assertFalse(any(name.endswith(("alerts.py", "analysis.py"))
                                     for name in archive.namelist()))
                self.assertNotIn("dependencies", manifest)
                self.assertTrue(manifest["config_flow"])
                self.assertNotIn("custom_components/ev_collector/maison.py", archive.namelist())
                for name in archive.namelist():
                    self.assertTrue(name.startswith("custom_components/ev_collector/"))
                    source = archive.read(name).decode()
                    if name.endswith(".json"):
                        json.loads(source)
                    elif name.endswith(".py"):
                        ast.parse(source, filename=name)
                        for prohibited in ("services.async_call", "services.call(", "requests.",
                                           "aiohttp.", "hass.bus.async_fire(", "update_entity("):
                            self.assertNotIn(prohibited, source)
            self.assertEqual(set(members()), set(archive.namelist()))

    def test_time_unit_guard_for_live_data_and_recorder(self):
        for unit, expected in (("min", "5"), ("h", "unavailable"), ("s", "unavailable")):
            state = SimpleNamespace(state="5", attributes={"unit_of_measurement": unit})
            self.assertEqual(projected_state(MAPPING, MAPPING["remaining"], state), expected)

    def test_time_zone_and_tariff_policy(self):
        options = policy(SETTINGS, "Europe/Paris")
        self.assertEqual(options["efficiency"], Decimal(".80"))
        self.assertEqual(options["tariffs"][0].since.astimezone(UTC),
                         datetime(2032, 3, 31, 22, tzinfo=UTC))
        with self.assertRaises(ValueError):
            policy(SETTINGS | {"since": None}, "UTC")
