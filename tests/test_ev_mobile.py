"""No HA runtime or phone. The optional module is loaded alone against fake services."""

import asyncio
from datetime import datetime, UTC
import importlib.util
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
import unittest
from unittest.mock import AsyncMock, Mock, patch

from scripts.build_ev_collector import members
from src.candidate.ev_charging.alerts import alert_tick, default_alerts


SPEC = importlib.util.spec_from_file_location(
    "ev_transport_fixture", Path(__file__).parents[1] / "src/candidate/ev_collector/mobile.py")
mobile = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(mobile)
PHONE, OTHER = "mobile_app_example", "mobile_app_second"
NOW = datetime(2033, 5, 6, 9, tzinfo=UTC)


def proposal():
    with TemporaryDirectory() as tmp:
        batch = []
        p = {"notifications": default_alerts() | {"enabled": True, "recipients": [PHONE, OTHER]}}
        snapshot = dict(zone="UTC", state="charging", last_soc=77, last_source=NOW,
                        last_plug="plugged", last_charge="charge_in_progress",
                        live={"start": NOW, "location": "home"})
        alert_tick(Path(tmp) / "demo.sqlite3", "demo", p, snapshot,
                   {"active": True, "data_available": True}, NOW, test_sink=lambda *args: batch.append(args))
        return batch


class LabTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.batch = proposal()
        self.token = self.batch[0][2]["data"]["actions"][0]["action"]
        self.active = SimpleNamespace(active=True, maison_alerts={"offer": self.token})
        self.user = SimpleNamespace(id="admin", is_admin=True, is_active=True, system_generated=False)
        self.remove = Mock()
        self.call = AsyncMock()
        self.lookup = AsyncMock(return_value=self.user)
        self.hass = SimpleNamespace(
            services=SimpleNamespace(async_services=lambda: {"notify": {PHONE: {}, OTHER: {}, "all": {}}},
                                     async_call=self.call),
            auth=SimpleNamespace(async_get_user=self.lookup),
            bus=SimpleNamespace(async_listen=Mock(return_value=self.remove)))

    def listen(self, callback):
        stop = mobile.async_listen(self.hass, self.active, callback)
        event, listen = self.hass.bus.async_listen.call_args.args
        self.assertEqual(event, "mobile_app_notification_action")
        return listen, stop

    def event(self, user_id="admin", action=None):
        data = {"action": action or self.token, "user_id": "admin"}
        return SimpleNamespace(data=data, context=SimpleNamespace(user_id=user_id))

    def test_mobile_excluded_from_all_ordinary_builds(self):
        for maison in (False, True):
            self.assertFalse(any(x.endswith("/mobile.py") for x in members(maison)))

    def test_mobile_explicit_lab_requires_maison(self):
        with self.assertRaises(ValueError):
            members(mobile_lab=True)
        files = members(maison=True, mobile_lab=True)
        prefix = "custom_components/ev_collector/"
        self.assertIn(b"MOBILE_LAB = True", files[prefix+"edition.py"])
        self.assertEqual(files[prefix+"mobile.py"], Path(SPEC.origin).read_bytes())

    async def test_real_proposal_format_to_stub_only(self):
        result = await mobile.async_send(self.hass, self.batch)
        self.assertEqual(result, {"accepted": 2, "failed": 0})
        self.assertEqual(self.call.await_count, 2)
        for record, item in zip(self.call.await_args_list, self.batch):
            self.assertEqual(record.args, item)
            self.assertEqual(record.kwargs, {"blocking": True})

    async def test_invalid_and_duplicate_destinations_cannot_be_called(self):
        valid = self.batch[0]
        bad = [("notify", x, valid[2]) for x in ("all", "mobile_app_missing", "mobile_app_a.b", 1)]
        bad.extend([("button", PHONE, valid[2]), ("notify", PHONE), {}, None])
        result = await mobile.async_send(self.hass, bad + [valid, valid])
        self.assertEqual(result, {"accepted": 1, "failed": len(bad)+1})
        self.call.assert_awaited_once()
        self.assertEqual(await mobile.async_send(self.hass, [valid]*13), {"accepted": 0, "failed": 13})
        self.call.assert_awaited_once()

    async def test_payload_cannot_relay_commands_or_custom_actions(self):
        base = self.batch[0][2]
        action = base["data"]["actions"][0]
        bad = [base | {"message": "command_activity"}, base | {"target": "other"},
               base | {"data": base["data"] | {"url": "forbidden"}}]
        for extra in ({"action": "OTHER"}, {"authenticationRequired": False}, {"uri": "forbidden"}):
            bad.append(base | {"data": base["data"] | {"actions": [action | extra]}})
        for payload in bad:
            self.assertEqual(await mobile.async_send(self.hass, [("notify", PHONE, payload)]),
                             {"accepted": 0, "failed": 1})
        self.call.assert_not_awaited()

    async def test_exception_and_timeout_are_counted_once(self):
        async def fail(domain, service, payload, **kw):
            if service == PHONE:
                await asyncio.Event().wait()
            raise ValueError("simulated failure")
        self.call.side_effect = fail
        with patch.object(mobile, "TIMEOUT", .01):
            self.assertEqual(await mobile.async_send(self.hass, self.batch), {"accepted": 0, "failed": 2})
        self.assertEqual(self.call.await_count, 2)

    async def test_rights_and_source_of_identity_checked_before_reply(self):
        callback = AsyncMock()
        listen, stop = self.listen(callback)
        await listen(self.event(None))
        await listen(self.event(action="EV_TRIP_other"))
        self.lookup.assert_not_awaited()
        for change in (None, {"id": "other"}, {"is_active": False}, {"is_admin": False},
                       {"system_generated": True}):
            self.lookup.return_value = None if change is None else SimpleNamespace(**(vars(self.user) | change))
            await listen(self.event())
        callback.assert_not_awaited()
        self.lookup.return_value = self.user
        await listen(self.event())
        callback.assert_awaited_once_with(self.token)
        stop()
        stop()
        self.remove.assert_called_once()
        await listen(self.event())
        callback.assert_awaited_once()

    async def test_unload_or_replacement_while_resolving_user_cancels_the_tap(self):
        callback = AsyncMock()
        for unload in (False, True):
            self.active.maison_alerts = {"offer": self.token}
            listen, stop = self.listen(callback)
            async def change(key):
                if unload:
                    stop()
                else:
                    self.active.maison_alerts.clear()
                return self.user
            self.lookup.side_effect = change
            await listen(self.event())
            callback.assert_not_awaited()
            stop()

    async def test_simultaneous_replies_serialize_until_consumption(self):
        async def consume(token):
            await asyncio.sleep(0)
            self.active.maison_alerts = {}
        callback = AsyncMock(side_effect=consume)
        listen, stop = self.listen(callback)
        await asyncio.gather(listen(self.event()), listen(self.event()))
        callback.assert_awaited_once_with(self.token)
        stop()
