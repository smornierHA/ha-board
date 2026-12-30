"""Public fixtures from the actual optional package. No HA connection or transport."""

import asyncio
from copy import deepcopy
from datetime import datetime, timedelta, UTC
from importlib import import_module
import json
import os
from pathlib import Path
import sys
import tempfile
from types import ModuleType, SimpleNamespace
import unittest

from scripts.build_ev_collector import members


class MemoryStore:
    saved = None
    blocked = False

    async def async_save(self, data):
        await asyncio.sleep(0)
        if not self.blocked:
            self.saved = deepcopy(data)

    async def async_load(self):
        return deepcopy(self.saved)


class MaisonTests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls):
        temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        package = ModuleType("ev_maison_fixture")
        package.__path__ = [str(Path(temp.name) / "custom_components/ev_collector")]
        for name, content in members(maison=True).items():
            file = Path(temp.name) / name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(content)
        sys.modules[package.__name__] = package
        cls.api = import_module("ev_maison_fixture.maison")
        cls.engine = import_module("ev_maison_fixture.ev_charging.collector")
        cls.addClassCleanup(cls.clean_modules)

    @staticmethod
    def clean_modules():
        for name in tuple(sys.modules):
            if name.split(".")[0] == "ev_maison_fixture":
                del sys.modules[name]

    async def asyncSetUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.hass = SimpleNamespace(data={"ev_collector": {}}, async_add_executor_job=asyncio.to_thread)
        self.store = MemoryStore()
        self.now = datetime(2024, 6, 2, 12, 0, tzinfo=UTC)
        self.instance = await self.start("demo", self.store)
        self.fields = dict(start="2024-06-02T10:00:00Z", end="2024-06-02T10:30:00Z",
                           start_soc=40, end_soc=44, location="home", partial=False)

    async def start(self, key, store, *, no_price=False):
        values = dict(capacity_kwh=40, efficiency_percent=80, target_soc=80, max_input_kw=11)
        if not no_price:
            values.update(price=0.3, since="2024-06-01")
        engine = self.engine.Collector(
            db_path=Path(self.temp.name) / (key+".db"), vehicle="ev_"+key,
            mapping={"source": "sensor.timestamp", "soc": "sensor.battery",
                     "plug": "sensor.plug", "charge": "sensor.charge"},
            options=self.engine.policy(values, "Europe/Paris"), execute=asyncio.to_thread,
            now=lambda: self.now)
        await self.api.async_prepare(self.hass, engine, store=store)
        await engine.async_start()
        self.hass.data["ev_collector"][key] = engine
        self.addAsyncCleanup(engine.async_stop)
        return engine

    async def request(self, command="view", **kwargs):
        if command != "view":
            kwargs.setdefault("entry_id", "demo")
        response = await asyncio.wait_for(self.api.async_request(
            self.hass, dict(type="ev_collector/"+command, **kwargs)), timeout=5)
        self.assertFalse(response["error"])
        return json.loads(json.dumps(response, allow_nan=False))

    def packet(self, minutes, level, state, plug="plugged"):
        stamp = self.now - timedelta(minutes=minutes)
        for field, value in dict(source=stamp.isoformat(), soc=str(level), charge=state,
                                 plug=plug).items():
            self.instance.accept(self.instance.mapping[field], value, stamp)

    async def open_charge(self):
        self.packet(10, 40, "not_in_charge", "unplugged")
        self.packet(5, 40, "charge_in_progress")
        self.packet(0, 42, "charge_in_progress")
        await self.instance.async_refresh()
        live = (await self.request())["report"]["live"]
        self.assertEqual(live["location"], "unknown")
        self.assertIsNone(live["quote"]["euros"])
        return live["start"]

    async def test_one_open_line_midnight_confirmation_restart_retransmission(self):
        self.now = self.now.replace(day=3, second=27)
        first = await self.open_charge()
        await self.request("place", start=first, location="home")
        observed = self.now
        declaration = dict(start=first, last=observed.isoformat(),
                           end=observed.replace(second=0).isoformat(), end_soc=42)
        self.assertEqual((await self.request())["report"]["session_status"], "charging")
        with self.assertRaises(self.api.Conflict):
            await self.request("confirm_end", **declaration)
        for offset, state in ((10, "waiting"), (239, "waiting"), (240, "confirm_end"),
                              (24 * 60, "confirm_end")):
            self.now = observed + timedelta(minutes=offset)
            await self.instance.async_tick()
            report = (await self.request())["report"]
            self.assertEqual(report["session_status"], state)
            self.assertEqual(report["can_confirm_end"], offset >= 240)
            self.assertFalse(report["history"])
            self.assertEqual(report["live"]["quote"]["euros"], 0.3)
        await self.instance.async_stop()
        self.instance = await self.start("demo", self.store)
        self.assertEqual((await self.request())["report"]["live"]["quote"]["euros"], 0.3)
        for invalid in (dict(end_soc=40), dict(end_soc=99), dict(end_soc=True),
                        dict(end=first), dict(end=(self.now+timedelta(days=1)).isoformat()),
                        dict(last=first), dict(start=observed.isoformat())):
            with self.assertRaises(ValueError):
                await self.request("confirm_end", **(declaration | invalid))
        count = self.instance.stored_events
        result = await self.request("confirm_end", **declaration)
        self.assertEqual(self.instance.stored_events, count)
        self.assertFalse(result["supervision_error"])
        self.assertEqual(result["report"]["manual_end"]["end"], declaration["end"])
        with self.assertRaises(self.api.Conflict):
            await self.request("confirm_end", **declaration)
        await self.instance.async_stop()
        self.instance = await self.start("demo", self.store)
        for event in (None, "echo", "same_level", "unplugged"):
            self.now += timedelta(minutes=1)
            if event == "echo":
                self.instance.accept("sensor.timestamp", observed.isoformat(), self.now)
            elif event == "same_level":
                self.packet(0, 42, "charge_in_progress")
            elif event == "unplugged":
                self.packet(0, 42, "not_in_charge", "unplugged")
            await self.instance.async_refresh()
            report = (await self.request())["report"]
            self.assertFalse(report["live"] or report["conflicts"])
            self.assertEqual(report["session_status"], "unplugged")
            [row] = report["history"]
            self.assertEqual((row["revision"], row["operation"]), (1, "confirm_end"))
            self.assertEqual((row["last_observed"], row["end_declared"]),
                             (declaration["last"], declaration["end"]))
            for period in ("week", "month", "year"):
                totals = report["totals"][period]
                self.assertEqual((totals["complete_count"], totals["euros"]), (1, 0.3))
        self.now += timedelta(minutes=3)
        self.packet(0, 42, "charge_in_progress")
        await self.instance.async_refresh()
        new = (await self.request())["report"]
        self.assertEqual(new["session_status"], "charging")
        self.assertNotEqual(new["live"]["start"], first)
        self.assertIsNone(new["manual_end"])

    async def test_confirmation_does_not_race_a_new_measurement(self):
        first = await self.open_charge()
        last = self.now.isoformat()
        self.now += timedelta(hours=5)
        self.packet(0, 46, "charge_in_progress")
        with self.assertRaises(self.api.Conflict):
            await self.request("confirm_end", start=first, last=last, end=last, end_soc=42)
        self.assertFalse(any(row.get("end_declared") for row in self.instance.report["history"]))

    async def test_offline_confirmation_no_automatic_cost_for_unknown_location(self):
        first = await self.open_charge()
        last = self.now.isoformat()
        self.now += timedelta(hours=5)
        self.instance.accept("sensor.timestamp", "unavailable", self.now)
        await self.instance.async_tick()
        view = (await self.request())["report"]
        self.assertEqual(view["session_status"], "unavailable")
        self.assertTrue(view["can_confirm_end"])
        self.assertEqual(view["last_live"]["end_soc"], 42)
        result = await self.request("confirm_end", start=first, last=last, end=last, end_soc=42)
        [item] = result["report"]["history"]
        self.assertIsNone(item["quote"]["euros"])
        self.assertEqual(item["location"], "unknown")

    async def test_place_persisted_after_restart_and_terminal_replay(self):
        start = await self.open_charge()
        reply = await self.request("place", start=start, location="home")
        self.assertEqual(reply["report"]["live"]["quote"]["euros"], 0.3)
        await self.instance.async_stop()
        self.instance = await self.start("demo", self.store)
        self.assertEqual((await self.request())["report"]["live"]["location"], "home")
        self.now += timedelta(minutes=6)
        self.packet(1, 44, "charge_ended")
        await self.instance.async_refresh()
        [session] = (await self.request())["report"]["history"]
        self.assertEqual(session["quote"]["euros"], 0.6)
        self.assertEqual(session["location"], "home")
        self.now += timedelta(minutes=4)
        self.packet(0, 44, "charge_in_progress")
        await self.instance.async_refresh()
        self.assertEqual((await self.request())["report"]["live"]["location"], "unknown")

    async def test_place_rejects_wrong_start_and_concurrent_claims(self):
        start = await self.open_charge()
        with self.assertRaises(ValueError):
            await self.request("place", start=start, location="other")
        with self.assertRaises(self.api.Conflict):
            await self.request("place", start=self.now.isoformat(), location="home")
        concurrent = await asyncio.gather(
            self.request("place", start=start, location="public"),
            self.request("place", start=start, location="home"), return_exceptions=True)
        self.assertIsInstance(concurrent[1], self.api.Conflict)
        live = concurrent[0]["report"]["live"]
        self.assertEqual(live["location"], "public")
        self.assertIsNone(live["quote"]["euros"])

    async def test_place_refuses_overlong_gap_without_waiting_for_timer(self):
        start = await self.open_charge()
        self.now += timedelta(hours=4)
        with self.assertRaises(self.api.Conflict):
            await self.request("place", start=start, location="home")
        last = (await self.request())["report"]["live"]
        self.assertTrue(last["provisional"])
        self.assertEqual(last["location"], "unknown")

    async def test_place_consumes_pending_close_before_attribution(self):
        start = await self.open_charge()
        self.now += timedelta(minutes=6)
        self.packet(1, 44, "charge_ended")
        with self.assertRaises(self.api.Conflict):
            await self.request("place", start=start, location="home")
        [session] = (await self.request())["report"]["history"]
        self.assertEqual(session["location"], "unknown")
        self.assertIsNone(session["quote"]["euros"])

    async def test_prefs_atomic_timezone_manual_restart_and_price_lock(self):
        charge = await self.request("session", operation="add", fields=self.fields)
        before = charge["report"]["history"][0]
        self.assertEqual(before["quote"]["euros"], 0.6)
        self.assertEqual(before["quote"]["grid_kwh"], 2)
        self.assertEqual(charge["preferences"]["tariffs"], [{"since": "2024-06-01", "rate": 0.3}])
        prefs = dict(charge["preferences"], mode="manual", manual=95, capacity=45,
                     efficiency=70, tariffs=[{"since": "2024-06-01", "rate": 0.45}])
        revised = await self.request("preferences", revision=1, preferences=prefs)
        self.assertEqual(revised["report"]["target_soc"], 95)
        self.assertEqual(revised["preferences"]["daily"], 80)
        await self.instance.async_stop()
        await self.start("demo", self.store)
        restored = await self.request()
        self.assertEqual(restored["revision"], 2)
        self.assertEqual(restored["preferences"], prefs)
        self.assertEqual(restored["report"]["efficiency"], 0.70)
        self.assertEqual(restored["report"]["history"][0], before)

    async def test_conflicting_writers_and_failed_store(self):
        prefs = (await self.request())["preferences"]
        async def change(target):
            return await self.request("preferences", revision=1, preferences=dict(prefs, daily=target))
        results = await asyncio.gather(change(82), change(83), return_exceptions=True)
        self.assertCountEqual([type(item) for item in results], [dict, self.api.Conflict])
        saved = await self.request()
        self.store.blocked = True
        with self.assertRaises(OSError):
            await self.request("preferences", revision=2, preferences=prefs)
        self.assertEqual(await self.request(), saved)

    async def test_validate_including_duplicate_dates_unknown_fields_and_numbers(self):
        prefs = (await self.request())["preferences"]
        for patch in ({"mode": "bad"}, {"daily": True}, {"manual": 101},
                      {"tariffs": prefs["tariffs"]*2}, {"tariffs": [{"since": "2024-06-31", "rate": 1}]},
                      {"efficiency": 0}, {"capacity": float("nan")}, {"other": 1}):
            with self.assertRaises(ValueError):
                await self.request("preferences", revision=1, preferences=dict(prefs, **patch))
        for patch in ({"other": True}, {"start": "2024-06-02T10:00:00"},
                      {"capacity_kwh": 12}, {"location": "bad"}, {"receipt_eur": -1},
                      {"start_soc": True}, {"metered_kwh": float("inf")}, {"end_soc": 38}):
            with self.assertRaises(ValueError):
                await self.request("session", operation="add", fields=dict(self.fields, **patch))
        self.assertEqual((await self.request())["report"]["history"], [])
        self.assertIsNone(self.store.saved)

    async def test_local_session_revisions_conflicts_and_no_double_count(self):
        async def update(op, **kwargs):
            result = await self.request("session", operation=op, **kwargs)
            return result["report"]
        first = await update("add", fields=self.fields)
        ref = first["history"][0]["reference"]
        edit = await update("edit", reference=ref, expected_revision=1,
                            fields={"metered_kwh": 3.2, "location": "public"})
        self.assertIsNone(edit["history"][0]["quote"]["euros"])
        self.assertEqual(edit["history"][0]["quote"]["energy_source"], "meter")
        with self.assertRaises(self.api.Conflict):
            await update("exclude", reference=ref, expected_revision=1)
        with self.assertRaises(ValueError):
            await update("add", fields=dict(self.fields, start="2024-06-02T10:03:00Z"))
        await update("edit", reference=ref, expected_revision=2, fields={"receipt_eur": 1.65})
        excluded = await update("exclude", reference=ref, expected_revision=3)
        self.assertEqual(excluded["totals"]["month"]["complete_count"], 0)
        restored = await update("restore", reference=ref, expected_revision=4)
        self.assertEqual(restored["totals"]["month"]["euros"], 1.65)
        self.assertEqual(restored["history"][0]["revision"], 5)

    async def test_diagnostics_distinguish_source_return_from_complete_recovery(self):
        await self.open_charge()
        first = (await self.request())["diagnostics"]
        self.assertEqual(first, dict(health="listening", active=True, data_available=True,
                                     pending=False, missing_count=0, terminal_missing=0,
                                     partial_sessions=0, history_incomplete=False))
        self.now += timedelta(minutes=1)
        self.instance.accept("sensor.timestamp", "unavailable", self.now)
        await self.instance.async_refresh()
        self.now += timedelta(minutes=1)
        self.instance.accept("sensor.timestamp", self.now.isoformat(), self.now)
        await self.instance.async_refresh()
        status = (await self.request())["diagnostics"]
        self.assertTrue(status["active"])
        self.assertFalse(status["data_available"])
        self.assertEqual(status["missing_count"], 3)
        self.assertNotEqual(status["health"], "listening")
        self.assertNotIn("sensor.", json.dumps(status))

    async def test_diagnostics_ambiguous_end_and_correction(self):
        await self.open_charge()
        stop = self.now + timedelta(minutes=5)
        for key, value, offset in (("source", stop.isoformat(), 0), ("charge", "charge_ended", 0),
                                   ("plug", "unplugged", 9)):
            self.now = stop + timedelta(seconds=offset)
            self.instance.accept(self.instance.mapping[key], value, self.now)
            await self.instance.async_refresh()
        self.now += timedelta(minutes=1)
        await self.instance.async_refresh()
        result = await self.request()
        diag = result["diagnostics"]
        self.assertEqual((diag["terminal_missing"], diag["partial_sessions"]), (1, 1))
        self.assertTrue(diag["history_incomplete"])
        row, = result["report"]["history"]
        fix = await self.request("session", operation="edit", reference=row["reference"],
                                 expected_revision=row["revision"], fields=dict(end_soc=44, partial=False))
        self.assertEqual(fix["diagnostics"]["terminal_missing"], 0)
        self.assertFalse(fix["diagnostics"]["history_incomplete"])

    async def test_diagnostics_stopped_never_confirm_silent_writes(self):
        await self.open_charge()
        await self.instance.async_stop()
        diag = (await self.request())["diagnostics"]
        self.assertFalse(diag["active"])
        self.assertFalse(diag["data_available"])
        self.assertEqual(diag["health"], "stopped")
        with self.assertRaises(self.api.Conflict):
            await self.request("session", operation="add", fields=self.fields)

    async def test_selection_isolation_and_missing_price(self):
        self.assertEqual((await self.request())["entry_id"], "demo")
        await self.start("second", MemoryStore(), no_price=True)
        with self.assertRaises(LookupError):
            await self.request()
        with self.assertRaises(LookupError):
            await self.request("session", entry_id="missing", operation="add", fields=self.fields)
        other = await self.request("session", entry_id="second", operation="add", fields=self.fields)
        self.assertIsNone(other["report"]["history"][0]["quote"]["euros"])
        self.assertEqual((await self.request(entry_id="demo"))["report"]["history"], [])



    async def test_roles_redact_admin_data_enforce_grant_and_native_permissions(self):
        reader = SimpleNamespace(id="guest", is_active=True, system_generated=False,
                                 permissions=SimpleNamespace(check_entity=lambda entity, policy: policy == "read"))
        view = {"type": "ev_collector/view"}
        with self.assertRaises(LookupError):
            await self.api.async_request(self.hass, view, viewer=reader)
        self.instance.maison_readers = {"guest"}
        self.instance.maison_alerts = {"offer": "hidden", "queue": [{"recipient": "private"}]}
        reply = await self.api.async_request(self.hass, view, viewer=reader)
        self.assertFalse(reply["can_admin"])
        self.assertNotIn("notifications", reply["preferences"])
        self.assertNotIn("vehicle", reply["report"])
        self.assertNotIn("queue", reply["alerts"])
        self.assertNotIn("offer", reply["alerts"])
        self.assertEqual((reply["temperatures"], reply["recipients"]), ([], []))
        for command in ("answer", "preferences", "place", "session", "confirm_end"):
            with self.assertRaises(LookupError):
                await self.api.async_request(self.hass, {"type": "ev_collector/"+command,
                                                         "entry_id": "demo"}, viewer=reader)
        for override in (dict(is_active=False), dict(system_generated=True),
                         dict(permissions=SimpleNamespace(check_entity=lambda key, _: key != "sensor.battery"))):
            who = SimpleNamespace(**(vars(reader) | override))
            with self.assertRaises(LookupError):
                await self.api.async_request(self.hass, view, viewer=who)

    async def test_private_defaults_for_existing_preferences(self):
        data = (await self.request())["preferences"]
        data.pop("notifications")
        self.store.saved = {"preferences": data, "revision": 8}
        await self.api.async_prepare(self.hass, self.instance, store=self.store)
        result = await self.request()
        self.assertFalse(result["preferences"]["notifications"]["enabled"])
        self.assertEqual(result["revision"], 8)
        self.assertEqual(self.store.saved["preferences"], data)

    async def test_reject_unregistered_destinations_and_foreign_temperatures(self):
        p = (await self.request())["preferences"]
        for n in ({"recipients": ["mobile_app_missing"]}, {"temperature": "sensor.room"},
                  {"enabled": True}, {"types": ["open"]}):
            with self.assertRaises(ValueError):
                await self.request("preferences", revision=1,
                                   preferences=p | {"notifications": p["notifications"] | n})
        self.assertIsNone(self.store.saved)

    async def test_forecast_diagnostic_and_inspection_of_closed_ledger(self):
        from scripts.inspect_ev_session import inspect
        self.assertIsNone(inspect(self.instance.db_path))
        await self.open_charge()
        self.assertIsNone((await self.request())["forecast"])
        self.now += timedelta(minutes=5)
        self.packet(0, 44, "charge_in_progress")
        await self.instance.async_refresh()
        await self.api.async_cycle(self.hass, self.instance)
        view = await self.request()
        self.assertFalse(view["supervision_error"])
        self.assertEqual(view["analysis"]["samples"], 3)
        self.assertEqual(view["analysis"]["median_min"], 5)
        self.assertEqual(view["forecast"]["minutes"], 90)
        self.assertEqual(view["forecast"]["points_per_hour"], 24)
        self.now += timedelta(minutes=6)
        self.packet(1, 46, "charge_ended", "unplugged")
        await self.instance.async_refresh()
        view = await self.request()
        self.assertIsNone(view["forecast"])
        a = view["analysis"]
        self.assertEqual([p["soc"] for p in a["points"]], [40, 42, 44, 46])
        self.assertEqual((a["duration_min"], a["grid_kwh"], a["euros"]), (15, 3, None))
        self.assertEqual((a["losses"], a["gaps"], a["lag_seconds"]), (0, 0, 0))
        data = self.instance.db_path.read_bytes()
        self.assertEqual(inspect(self.instance.db_path), a)
        self.assertEqual(data, self.instance.db_path.read_bytes())

    async def test_gap_offline_and_paused_no_eta(self):
        await self.open_charge()
        self.now += timedelta(minutes=5)
        self.packet(0, 42, "waiting_for_current_charge")
        await self.instance.async_refresh()
        self.assertIsNone((await self.request())["forecast"])
        self.now += timedelta(minutes=12)
        self.packet(0, 42, "not_in_charge", "unplugged")
        await self.instance.async_refresh()
        self.assertIsNone((await self.request())["forecast"])
        summary = (await self.request())["analysis"]
        self.assertTrue(summary["partial"])
        self.assertEqual(summary["gaps"], 1)

    async def test_continuous_proposals_without_browser_and_override(self):
        device = "mobile_app_example"
        state = SimpleNamespace(entity_id="sensor.outdoor", state="-4.2", last_updated=self.now,
                                attributes={"device_class": "temperature", "unit_of_measurement": "°C"})
        self.hass.services = SimpleNamespace(async_services=lambda: {"notify": {device: {}, "other": {}}})
        self.hass.states = SimpleNamespace(async_all=lambda domain: [state], get=lambda key: state)
        initial = await self.request()
        self.assertEqual(initial["recipients"], [device])
        self.assertEqual(initial["temperatures"], ["sensor.outdoor"])
        p = initial["preferences"]
        p["notifications"].update(enabled=True, recipients=[device], temperature="sensor.outdoor")
        view = await self.request("preferences", revision=1, preferences=p)
        self.assertEqual(view["temperature_c"], -4.2)
        self.packet(9, 75, "not_in_charge", "unplugged")
        self.packet(4, 75, "charge_in_progress")
        await self.instance.async_refresh()
        await self.request("place", start=self.instance.report["live"]["start"].isoformat(), location="home")
        self.now += timedelta(minutes=1)
        self.packet(0, 77, "charge_in_progress")
        await self.instance.async_refresh()
        await self.api.async_cycle(self.hass, self.instance)
        self.assertFalse(self.instance.maison_fault)
        a = (await self.request())["alerts"]
        self.assertIn("prealert", a["queue"][0]["codes"])
        self.assertTrue(a["offer"])
        valid = await self.request("answer", action=a["offer"])
        self.assertEqual(valid["alerts"]["target"], 100)
        self.assertEqual(valid["preferences"]["daily"], 80)
        with self.assertRaises(self.api.Conflict):
            await self.request("answer", action=a["offer"])
        self.now += timedelta(minutes=11)
        await self.instance.async_tick()
        await self.api.async_cycle(self.hass, self.instance)
        lost = await self.request()
        self.assertIn("offline", lost["alerts"]["queue"][0]["codes"])
        self.assertIsNone(lost["temperature_c"])

    async def test_lab_only_cycle_transport_and_reply_use_synthetic_bus(self):
        from unittest.mock import AsyncMock, Mock

        package = ModuleType("ev_lab_fixture")
        root = Path(self.temp.name) / "lab"
        package.__path__ = [str(root / "custom_components/ev_collector")]
        for name, content in members(maison=True, mobile_lab=True).items():
            file = root / name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(content)
        sys.modules[package.__name__] = package

        def clean_lab():
            for name in tuple(sys.modules):
                if name.split(".")[0] == package.__name__:
                    del sys.modules[name]

        self.addCleanup(clean_lab)
        self.api = import_module("ev_lab_fixture.maison")
        self.engine = import_module("ev_lab_fixture.ev_charging.collector")
        self.instance = await self.start("lab", MemoryStore())
        device = "mobile_app_example"
        sent, remove = AsyncMock(), Mock()
        self.hass.services = SimpleNamespace(async_services=lambda: {"notify": {device: {}}}, async_call=sent)
        self.hass.bus = SimpleNamespace(async_listen=Mock(return_value=remove))
        admin = SimpleNamespace(id="admin", is_admin=True, is_active=True, system_generated=False)
        self.hass.auth = SimpleNamespace(async_get_user=AsyncMock(return_value=admin))
        entry = SimpleNamespace(entry_id="lab", async_on_unload=Mock())
        self.api.attach_lab_listener(self.hass, entry, self.instance)
        event, receive = self.hass.bus.async_listen.call_args.args
        self.assertEqual(event, "mobile_app_notification_action")
        p = (await self.request(entry_id="lab"))["preferences"]
        p["notifications"].update(enabled=True, recipients=[device])
        await self.request("preferences", entry_id="lab", revision=1, preferences=p)
        self.packet(9, 75, "not_in_charge", "unplugged")
        self.packet(4, 75, "charge_in_progress")
        await self.instance.async_refresh()
        await self.request("place", entry_id="lab", start=self.instance.report["live"]["start"].isoformat(),
                           location="home")
        sent.reset_mock()
        self.now += timedelta(minutes=1)
        self.packet(0, 77, "charge_in_progress")
        await self.instance.async_refresh()
        await self.api.async_cycle(self.hass, self.instance)
        await self.api.async_cycle(self.hass, self.instance)
        sent.assert_awaited_once()
        domain, service, payload = sent.await_args.args
        self.assertEqual((domain, service), ("notify", device))
        token = payload["data"]["actions"][0]["action"]
        reply = SimpleNamespace(data={"action": token}, context=SimpleNamespace(user_id="admin"))
        await asyncio.gather(receive(reply), receive(reply))
        result = await self.request(entry_id="lab")
        self.assertEqual(result["alerts"]["target"], 100)
        self.assertEqual(result["preferences"]["daily"], 80)
        self.assertEqual(self.hass.auth.async_get_user.await_count, 1)
        self.assertIsNone(self.instance.maison_alerts["offer"])
        entry.async_on_unload.call_args.args[0]()
        remove.assert_called_once()

    async def test_fault_of_optional_analysis_does_not_stop_collector(self):
        from unittest.mock import patch
        await self.open_charge()
        with patch.object(self.api, "alert_tick", side_effect=OSError("test")):
            await self.api.async_cycle(self.hass, self.instance)
            reply = await self.request()
            self.assertTrue(reply["supervision_error"])
            self.assertFalse(reply["error"])
            self.assertTrue(reply["diagnostics"]["active"])
        await self.api.async_cycle(self.hass, self.instance)
        self.assertFalse((await self.request())["supervision_error"])


if os.environ.get("EV_TEST_HOME_ASSISTANT") == "1":
    class NativeMaisonTests(unittest.IsolatedAsyncioTestCase):
        """Opt-in verification in an isolated HA Core installation, without network setup."""

        async def test_native_websocket_schemas_permissions_and_store(self):
            from homeassistant.components import websocket_api as ws
            from homeassistant.core import HomeAssistant
            from homeassistant.exceptions import Unauthorized

            temp = tempfile.TemporaryDirectory()
            self.addCleanup(temp.cleanup)
            for name, content in members(maison=True).items():
                file = Path(temp.name) / name
                file.parent.mkdir(parents=True, exist_ok=True)
                file.write_bytes(content)
            sys.path.insert(0, temp.name)
            self.addCleanup(sys.path.remove, temp.name)
            from custom_components.ev_collector import maison
            from custom_components.ev_collector.ev_charging.collector import Collector, policy
            self.assertTrue(Path(maison.__file__).resolve().is_relative_to(Path(temp.name).resolve()))
            hass = HomeAssistant(temp.name)
            self.addAsyncCleanup(hass.async_stop, force=True)
            await maison.async_setup(hass)
            values = dict(capacity_kwh=40, efficiency_percent=80, max_input_kw=11, target_soc=80)
            instance = Collector(db_path=Path(temp.name)/"demo.db", vehicle="ev_demo",
                                 mapping={"soc": "sensor.a", "source": "sensor.b"},
                                 options=policy(values, "Europe/Paris"),
                                 execute=hass.async_add_executor_job)
            hass.data["ev_collector"] = {"demo": instance}
            await maison.async_prepare(hass, instance)
            await instance.async_start()
            self.addAsyncCleanup(instance.async_stop)

            async def request(cmd, **kwargs):
                future = asyncio.get_running_loop().create_future()
                conn = SimpleNamespace(user=SimpleNamespace(is_admin=False),
                                       send_result=lambda i, r: future.set_result(r),
                                       send_error=lambda i, c, m: future.set_exception(ValueError(c)),
                                       async_handle_exception=lambda i, e: future.set_exception(e))
                name = "ev_collector/" + cmd
                fun, schema = hass.data[ws.DOMAIN][name]
                msg = schema(dict(id=1, type=name, **kwargs))
                with self.assertRaises(Unauthorized):
                    fun(hass, conn, msg)
                conn.user.is_admin = True
                fun(hass, conn, msg)
                result = await asyncio.wait_for(future, timeout=5)
                return json.loads(json.dumps(result, allow_nan=False))

            view, schema = hass.data[ws.DOMAIN]["ev_collector/view"]
            result = asyncio.get_running_loop().create_future()
            guest = SimpleNamespace(is_admin=False, id="allowed", is_active=True, system_generated=False,
                                    permissions=SimpleNamespace(check_entity=lambda k, p: True))
            connection = SimpleNamespace(user=guest, send_result=lambda i,r: result.set_result(r),
                                         async_handle_exception=lambda i,e: result.set_exception(e))
            instance.maison_readers = {guest.id}
            view(hass, connection, schema({"id": 10, "type": "ev_collector/view"}))
            readonly = await asyncio.wait_for(result, 5)
            self.assertFalse(readonly["can_admin"])
            self.assertNotIn("notifications", readonly["preferences"])
            for write in ("preferences", "place", "session", "answer"):
                handler, _ = hass.data[ws.DOMAIN]["ev_collector/"+write]
                with self.assertRaises(Unauthorized):
                    handler(hass, connection, {})
            instance.maison_readers = set()
            with self.assertRaises(Unauthorized):
                view(hass, connection, schema({"id": 11, "type": "ev_collector/view"}))
            initial = await request("view")
            with self.assertRaisesRegex(ValueError, "conflict"):
                await request("place", entry_id="demo", start="2024-06-02T10:00:00Z",
                              location="home")
            prefs = dict(initial["preferences"], mode="manual", manual=95,
                         tariffs=[{"since": "2024-06-01", "rate": 0.3}])
            updated = await request("preferences", entry_id="demo", revision=initial["revision"],
                                    preferences=prefs)
            self.assertEqual(updated["report"]["target_soc"], 95)
            await maison.async_prepare(hass, instance)
            self.assertEqual((instance.maison_revision, instance.maison_preferences), (2, prefs))
            fields = dict(start="2024-06-02T10:00:00Z", end="2024-06-02T10:30:00Z",
                          start_soc=40, end_soc=44, location="home")
            added = await request("session", entry_id="demo", operation="add", fields=fields)
            self.assertEqual(added["report"]["history"][0]["quote"]["euros"], 0.6)
            with self.assertRaisesRegex(ValueError, "conflict"):
                await request("preferences", entry_id="demo", revision=1, preferences=prefs)
