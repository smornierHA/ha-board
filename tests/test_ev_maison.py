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

    async def test_place_refuses_expired_source_without_waiting_for_timer(self):
        start = await self.open_charge()
        self.now += timedelta(minutes=10)
        with self.assertRaises(self.api.Conflict):
            await self.request("place", start=start, location="home")
        self.assertIsNone((await self.request())["report"]["live"])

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
