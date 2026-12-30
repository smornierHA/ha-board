"""Explicit production profile, disk-backed ledger and local service doubles only."""

import asyncio
from copy import deepcopy
from datetime import datetime, timedelta, UTC
from enum import Enum
from importlib import import_module
import json
from pathlib import Path
import sys
import tempfile
from types import ModuleType, SimpleNamespace as NS
import unittest
from unittest.mock import AsyncMock, Mock, patch

from scripts.build_ev_collector import members

DEVICE = "mobile_app_example"
OTHER = "mobile_app_spare"
STATE = Enum("State", {"LOADED": "loaded", "FAILED": "failed"})


class Store:
    saved = None

    async def async_save(self, data):
        self.saved = deepcopy(data)

    async def async_load(self):
        return deepcopy(self.saved)


class DeliveryTests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls):
        temp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        package = ModuleType("delivery_fixture")
        package.__path__ = [str(Path(temp.name) / "custom_components/ev_collector")]
        for name, content in members(maison=True, delivery=True).items():
            file = Path(temp.name) / name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(content)
        sys.modules[package.__name__] = package
        cls.api = import_module("delivery_fixture.maison")
        cls.engine = import_module("delivery_fixture.ev_charging.collector")
        cls.delivery = cls.api.delivery
        for name in tuple(sys.modules):
            if name.split(".")[0] == package.__name__:
                cls.addClassCleanup(sys.modules.pop, name, None)

    async def asyncSetUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.db = Path(t.name) / "demo.sqlite3"
        self.now = datetime(2032, 1, 1, 12, 0, tzinfo=UTC)
        self.store = Store()
        self.registry = {DEVICE: "first", OTHER: "second"}
        self.entries = [NS(entry_id=name, state=STATE.LOADED,
                           data=dict(user_id="owner", device_id=name, device_name=name[11:],
                                     os_name="iOS", webhook_id=route))
                        for name, route in self.registry.items()]
        self.owner = NS(id="owner", is_admin=True, is_active=True, system_generated=False)
        self.user = NS(id="viewer", is_admin=False, is_active=True, system_generated=False)
        self.sent = AsyncMock()
        self.hass = NS(
            data={"ev_collector": {}, "mobile_app": {"notify": NS(registered_targets=self.registry)}},
            services=NS(async_services=lambda: {"notify": self.registry}, async_call=self.sent,
                        has_service=lambda domain, key: domain == "notify" and key in self.registry),
            config_entries=NS(async_entries=lambda _: self.entries),
            auth=NS(async_get_user=AsyncMock(side_effect=lambda uid: {"owner": self.owner,
                                                                      "viewer": self.user}.get(uid))),
            bus=NS(async_listen=Mock()), async_add_executor_job=asyncio.to_thread,
            async_create_task=asyncio.create_task)
        # Stub the HA imports without replacing any modules in the live test process.
        def registration(hass, device):
            with patch.dict(sys.modules, {"homeassistant.components.mobile_app.const": NS(DATA_NOTIFY="notify"),
                                         "homeassistant.util": NS(slugify=str.lower)}):
                return native(hass, device)

        native = self.delivery._registration
        mock = patch.object(self.delivery, "_registration", registration)
        mock.start()
        self.addCleanup(mock.stop)
        await self.open()

    async def open(self):
        values = dict(capacity_kwh=40, efficiency_percent=80, target_soc=80, max_input_kw=22)
        self.c = self.engine.Collector(
            db_path=self.db, vehicle="ev_demo",
            mapping={k: "sensor."+k for k in ("source", "soc", "plug", "charge")},
            options=self.engine.policy(values, "UTC"), execute=asyncio.to_thread,
            now=lambda: self.now)
        await self.api.async_prepare(self.hass, self.c, store=self.store)
        await self.c.async_start()
        self.hass.data["ev_collector"]["demo"] = self.c
        self.addAsyncCleanup(self.c.async_stop)

    async def action(self, uid="owner", **args):
        return await self.delivery.configure(self.hass, NS(context=NS(user_id=uid), data=args))

    async def save(self, **args):
        p = deepcopy(self.c.maison_preferences)
        p.update(args)
        return await self.api.async_request(self.hass, {
            "type": "ev_collector/preferences", "entry_id": "demo", "preferences": p,
            "revision": self.c.maison_revision})

    async def tick(self, level=75, state="charge_in_progress", plug="plugged"):
        self.now += timedelta(minutes=5)
        for k, v in dict(source=self.now.isoformat(), soc=str(level), charge=state, plug=plug).items():
            self.c.accept(self.c.mapping[k], v, self.now)
        await self.c.async_refresh()
        await self.api.async_cycle(self.hass, self.c)
        await asyncio.gather(*self.c.push_jobs)

    def test_delivery_is_separate(self):
        for args in ({}, {"maison": True}, {"maison": True, "mobile_lab": True}):
            self.assertFalse(any(f.endswith(("delivery.py", "services.yaml")) for f in members(**args)))
        for args in ({}, {"maison": True, "mobile_lab": True}):
            with self.assertRaises(ValueError):
                members(**args, delivery=True)
        self.assertFalse(any(f.endswith("mobile.py") for f in members(maison=True, delivery=True)))

    async def test_confirmation_identity_and_expurgated_status(self):
        for uid in (None, "viewer", "unknown"):
            with self.assertRaises(PermissionError):
                await self.action(uid, enabled=True, recipient=DEVICE, confirmed=True)
        with self.assertRaises(ValueError):
            await self.action(enabled=True, recipient=DEVICE)
        with self.assertRaises(ValueError):
            await self.action(enabled=True, recipient="all", confirmed=True)
        self.assertTrue((await self.action(recipient=DEVICE))["recipient_valid"])
        self.assertIsNone(self.store.saved)
        info = await self.action(enabled=True, recipient=DEVICE, confirmed=True)
        self.assertEqual(info["types"], ["started", "finished", "prealert", "target"])
        self.assertTrue(info["private"] and info["enabled"])
        self.assertNotIn(DEVICE, json.dumps(info))
        self.assertNotIn("first", json.dumps(self.store.saved))
        self.sent.assert_not_awaited()

    async def test_ambiguous_disabled_non_ios_and_rerouted_devices(self):
        entry = self.entries[0]
        self.entries.append(entry)
        self.assertFalse((await self.action(recipient=DEVICE))["recipient_valid"])
        self.entries.pop()
        entry.state = STATE.FAILED
        self.assertFalse((await self.action(recipient=DEVICE))["recipient_valid"])
        entry.state = STATE.LOADED
        entry.data["os_name"] = "Android"
        self.assertFalse((await self.action(recipient=DEVICE))["recipient_valid"])
        entry.data["os_name"] = "iOS"
        entry.data["user_id"] = "viewer"
        self.assertFalse((await self.action(recipient=DEVICE))["recipient_valid"])
        entry.data["user_id"] = "owner"
        self.registry[DEVICE] = "unexpected"
        self.assertFalse((await self.action(recipient=DEVICE))["recipient_valid"])

    async def test_real_contract_private_only_no_replay_after_restart(self):
        await self.action(enabled=True, recipient=DEVICE, confirmed=True)
        await self.tick(75, "not_in_charge", "unplugged")
        await self.tick()
        self.sent.assert_awaited_once()
        domain, name, payload = self.sent.await_args.args
        self.assertEqual((domain, name), ("notify", DEVICE))
        self.assertNotIn("75", payload["message"])
        self.assertEqual(set(payload["data"]), {"tag"})
        await self.tick(77)
        self.assertEqual(self.sent.await_count, 2)
        await self.c.async_stop()
        await self.open()
        await self.api.async_cycle(self.hass, self.c)
        await asyncio.gather(*self.c.push_jobs)
        self.assertEqual(self.sent.await_count, 2)
        await self.tick(80, "charge_ended", "unplugged")
        self.assertTrue(self.c.report["deferred"])
        self.now += timedelta(seconds=31)
        await self.c.async_tick()
        await self.api.async_cycle(self.hass, self.c)
        await asyncio.gather(*self.c.push_jobs)
        self.assertEqual(self.sent.await_count, 3)
        self.assertEqual(set(self.c.maison_alerts["queue"][0]["codes"]), {"finished", "target"})
        self.assertEqual((await self.action())["accepted"], 1)

    async def test_unavailable_or_reassigned_device_fails_closed(self):
        await self.action(enabled=True, recipient=DEVICE, confirmed=True)
        self.entries[0].data["device_id"] = "reassigned"
        await self.tick()
        self.assertEqual((await self.action())["failed"], 1)
        self.entries[0].data["device_id"] = DEVICE
        await self.tick(76)
        self.sent.assert_not_awaited()

    async def test_multiple_authorized_destinations_full_revocation_and_no_retry(self):
        await self.action(enabled=True, recipients=[DEVICE, OTHER], confirmed=True)
        self.sent.side_effect = TimeoutError()
        await self.tick()
        self.assertEqual((await self.action())["failed"], 2)
        await self.tick(76)
        self.assertEqual(self.sent.await_count, 2)
        self.assertFalse((await self.action(enabled=False))["enabled"])
        await self.tick(77)
        self.assertEqual(self.sent.await_count, 2)
        self.assertEqual(self.c.push_bindings, {})

    async def test_card_edit_cannot_grant_or_leak_binding(self):
        await self.action(enabled=True, recipient=DEVICE, confirmed=True)
        view = await self.save(manual=95)
        self.assertTrue(view["delivery"]["enabled"])
        self.assertEqual(view["delivery"]["approved"], [DEVICE])
        limited = await self.api._snapshot(self.hass, self.c, "demo", False)
        self.assertNotIn("delivery", limited)
        self.assertNotIn(DEVICE, json.dumps(limited))
        with self.assertRaises(ValueError):
            await self.save(notifications=dict(view["preferences"]["notifications"], recipients=[OTHER]))
        disabled = await self.save(delivery=False)
        self.assertFalse(disabled["delivery"]["enabled"])
        await self.tick()
        await self.save(delivery=True)
        await self.tick(76)
        self.sent.assert_not_awaited()

    async def test_private_mode_excludes_actions_and_rejects_contextless_reply(self):
        await self.action(enabled=True, recipient=DEVICE, confirmed=True)
        ready = dict(self.c.maison_preferences["notifications"], types=["prealert", "override"])
        await self.save(notifications=ready)
        await self.tick()
        await self.api.async_request(self.hass, dict(type="ev_collector/place", entry_id="demo",
                                     location="home", start=self.c.report["live"]["start"].isoformat()))
        await self.tick(77)
        self.assertNotIn("actions", self.sent.await_args.args[2]["data"])
        self.delivery.attach(self.hass, NS(entry_id="demo", async_on_unload=Mock()), self.c)
        receive = self.hass.bus.async_listen.call_args.args[1]
        offer = self.c.maison_alerts["offer"]
        await receive(NS(data={"action": offer}, context=NS(user_id="owner")))
        self.assertEqual(self.c.maison_alerts["target"], 80)

    async def test_unlocked_action_only_for_current_approved_admin_and_offer(self):
        await self.action(enabled=True, recipient=DEVICE, confirmed=True)
        ready = dict(self.c.maison_preferences["notifications"], private=False,
                     types=["prealert", "override"])
        await self.save(notifications=ready)
        await self.tick()
        await self.api.async_request(self.hass, dict(type="ev_collector/place", entry_id="demo",
                                     location="home", start=self.c.report["live"]["start"].isoformat()))
        await self.tick(77)
        button = self.sent.await_args.args[2]["data"]["actions"][0]
        self.assertTrue(button["authenticationRequired"])
        self.delivery.attach(self.hass, NS(entry_id="demo", async_on_unload=Mock()), self.c)
        receive = self.hass.bus.async_listen.call_args.args[1]

        async def answer(uid):
            await receive(NS(data={"action": button["action"], "user_id": "owner"},
                             context=NS(user_id=uid)))

        await answer(None)
        await answer("viewer")
        self.registry[DEVICE] = "unknown"
        await answer("owner")
        self.assertEqual(self.c.maison_alerts["target"], 80)
        self.registry[DEVICE] = "first"
        await asyncio.gather(answer("owner"), answer("owner"))
        self.assertEqual(self.c.maison_alerts["target"], 100)
        self.assertIsNone(self.c.maison_alerts["offer"])
        self.assertEqual(self.c.maison_preferences["daily"], 80)
