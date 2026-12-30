"""Private on-disk fixture; app proposals go only to a fake callable."""

from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from zoneinfo import ZoneInfo

from src.candidate.ev_charging.alerts import alert_tick, default_alerts, validate_alerts
from src.candidate.ev_charging.collector import Collector, policy


T = datetime(2033, 5, 6, 9, tzinfo=UTC)
M = timedelta(minutes=1)
PHONE = "mobile_app_example"
OTHER = "mobile_app_second"
DIAG = {"active": True, "data_available": True}


def packet(t, soc, start=0, status="charging", place="home"):
    stamp = T + t * M
    plug = "unplugged" if status == "unplugged" else "plugged"
    signal = {"charging": "charge_in_progress", "waiting": "waiting_for_current_charge"}
    return dict(zone="UTC", state=status, last_soc=soc, last_source=stamp,
                last_plug=plug, last_charge=signal.get(status, "not_in_charge"),
                live={"start": T + start * M, "location": place} if status == "charging" else None)


class ProposalTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "ev.sqlite3"
        self.config = default_alerts() | {"enabled": True, "recipients": [PHONE], "private": False}
        self.p = {"notifications": self.config}
        self.recorded = []

    def step(self, t, soc=77, *, report=None, diag=DIAG, car="demo", **kwargs):
        self.recorded.clear()
        if report is None:
            report = packet(t, soc)
        return alert_tick(self.path, car, self.p, report, diag, T + t*M,
                          test_sink=lambda *args: self.recorded.append(args), **kwargs)

    def test_validate_only_local_mobile_destinations_and_strict_inputs(self):
        self.assertFalse(default_alerts()["enabled"])
        for bad in ({"enabled": 1}, {"private": "yes"}, {"from": "25:00"}, {"until": "10:60"},
                    {"types": ["bad"]}, {"types": ["started", "started"]}, {"types": ["target", 2]},
                    {"temperature": "button.demo"}, {"recipients": [PHONE, PHONE]},
                    {"recipients": ["notify.all"]}, {"recipients": ["mobile_app_a.b"]},
                    {"recipients": ["mobile_app_a\n"]}, {"recipients": ["mobile_app_" + "x"*140]},
                    {"recipients": ["mobile_app_" + str(i) for i in range(13)]}, {"other": 1}):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                validate_alerts(self.config | bad)

    def test_two_destinations_private_grouped_payload_per_event_no_replay(self):
        self.config.update(recipients=[PHONE, OTHER], private=True)
        a = self.step(0)
        self.assertEqual(len(a["queue"]), 2)
        for (domain, service, data), proposal in zip(self.recorded, a["queue"]):
            self.assertEqual((domain, service, data), ("notify", proposal["recipient"], proposal["payload"]))
            self.assertEqual(proposal["codes"], ["started", "prealert"])
            self.assertNotIn("%", data["message"])
            self.assertNotIn("demo", str(data))
            action = data["data"]["actions"][0]
            self.assertTrue(action["authenticationRequired"])
            self.assertEqual(action["action"], a["offer"])
        self.assertEqual(self.step(1), a)
        self.assertFalse(self.recorded)
        self.config["recipients"] = [OTHER]
        changed = self.step(2, response=a["offer"])
        self.assertEqual(changed["reply"], "refused")
        self.assertEqual([x["recipient"] for x in changed["queue"]], [OTHER])

    def test_all_disabled_recipients_missing_or_event_muted_no_backfill(self):
        for i, overrides in enumerate(({"enabled": False}, {"recipients": []},
                                       {"types": ["cold"]}, {"types": []})):
            original = self.p["notifications"]
            self.p["notifications"] = original | overrides
            self.assertEqual(self.step(0, car=str(i))["queue"], [])
            self.p["notifications"] = original
            self.assertEqual(self.step(1, car=str(i))["queue"], [])
        self.config.update(types=["prealert"])
        first = self.step(0)
        self.assertEqual(first["queue"][0]["codes"], ["prealert"])
        self.assertIsNone(first["offer"])
        self.assertNotIn("actions", first["queue"][0]["payload"]["data"])

    def test_cross_midnight_and_local_timezone_half_open_window(self):
        self.config.update({"from": "23:00", "until": "07:00"})
        for t, expected in ((11*60+59, False), (12*60, True), (17*60, True), (20*60, False)):
            res = self.step(t, zone=ZoneInfo("Europe/Paris"), car=str(t))
            self.assertEqual(bool(res["queue"]), expected)
        self.config.update({"from": "08:00", "until": "09:00"})
        self.assertFalse(self.step(0)["queue"])
        self.config["until"] = "10:00"
        self.assertFalse(self.step(1)["queue"])
        self.assertEqual(self.step(5, 80)["queue"][0]["codes"], ["target"])

    def test_critical_and_winter_follow_current_fresh_sensor(self):
        self.config["temperature"] = "sensor.demo"
        def parked(t, soc, temp=-2, age=0):
            return self.step(t, report=packet(t, soc, status="unplugged"),
                             celsius=temp, temperature_at=T+(t-age)*M)
        for t, level, temp, age, expected in ((0, 30, -1, 0, "recommended"),
                                             (5, 15, -1, 31, "low"),
                                             (10, 10, -1, 0, "critical")):
            item = parked(t, level, temp, age)["queue"][0]
            self.assertEqual(item["codes"], [expected, "cold"] if t == 10 else [expected])
        parked(20, 12, 0)
        parked(35, 10, 0)
        self.assertFalse(self.recorded)
        self.assertEqual(parked(70, 10, 0)["queue"][0]["codes"], ["critical"])
        self.assertEqual(len(self.recorded), 1)
        self.p["winter"] = False
        self.assertEqual(parked(150, 9)["queue"][0]["codes"], ["critical"])
        self.assertFalse(self.recorded)

    def test_two_sessions_two_vehicles_and_retained_tags(self):
        tags = set()
        for car in ("alpha", "beta"):
            for start in (0, 20):
                for i, soc, code in ((0, 76, "started"), (5, 77, "prealert"), (10, 80, "target")):
                    s = self.step(start+i, report=packet(start+i, soc, start=start), car=car)
                    self.assertEqual(s["queue"][0]["codes"], [code])
                    tags.add(s["queue"][0]["payload"]["data"]["tag"])
        self.assertEqual(len(tags), 12)

    def test_override_applies_once_until_unplugging_no_daily_mutation(self):
        first = self.step(0)
        goal = self.step(5, 80)
        self.assertTrue(goal["offer"])
        self.assertNotEqual(first["offer"], goal["offer"])
        self.assertEqual(self.step(5, 80, response=first["offer"])["reply"], "refused")
        accepted = self.step(6, 80, response=goal["offer"])
        self.assertEqual(accepted["target"], 100)
        self.assertEqual(accepted["reply"], "accepted")
        self.assertEqual(accepted["override_start"], T.isoformat())
        self.assertEqual(accepted["queue"][0]["codes"], ["override"])
        self.assertEqual(self.step(7, 81, response=goal["offer"])["reply"], "refused")
        for t, soc, code in ((27, 97, "prealert"), (32, 100, "target")):
            s = self.step(t, soc)
            self.assertEqual(s["queue"][0]["codes"], [code])
            self.assertIn("100 %", s["queue"][0]["payload"]["message"])
            self.assertIsNone(s["offer"])
        parked = packet(33, 100, status="unplugged")
        parked["history"] = [dict(start=T, end=T+33*M, end_soc=100, reason="unplugged")]
        final = self.step(33, report=parked)
        self.assertEqual((final["target"], final["override_start"]), (80, None))
        self.assertEqual(final["queue"][0]["codes"], ["finished", "unplugged"])
        self.assertEqual(self.step(34, report=parked)["queue"], final["queue"])
        self.assertEqual(self.step(50, report=packet(50, 77, start=50))["target"], 80)
        self.assertNotIn("daily", self.p)

    def test_offer_expires_and_cannot_cross_session_permission_or_vehicle(self):
        for i, (t, destination, change) in enumerate(((5, {}, {}), (1, {"place": "public"}, {}),
                                                    (1, {"place": "unknown"}, {}),
                                                    (1, {"start": 1}, {}), (1, {"status": "waiting"}, {}),
                                                    (1, {}, {"enabled": False}),
                                                    (1, {}, {"types": ["started", "target"]}))):
            original = self.p["notifications"]
            offer = self.step(0, car=str(i))["offer"]
            self.p["notifications"] = original | change
            result = self.step(t, report=packet(t, 77, **destination), response=offer, car=str(i))
            self.assertEqual(result["reply"], "refused")
            self.assertIsNone(result["override_start"])
            self.p["notifications"] = original
        first = self.step(0, car="first")
        self.assertEqual(self.step(0, car="other", response=first["offer"])["reply"], "refused")

    def test_deferred_terminal_interruption_and_later_unplug_independent(self):
        self.step(0, 60)
        idle = packet(5, 61, status="idle")
        deferred = self.step(5, report=idle | {"deferred": ["pending"]})
        self.assertFalse(self.recorded)
        row = dict(start=T, end=T+5*M, end_soc="61", reason="idle")
        idle["history"] = [row]
        end = self.step(6, report=idle)
        self.assertEqual(end["queue"][0]["codes"], ["interrupted"])
        self.assertEqual(len(end["queue"]), len(deferred["queue"]) + 1)
        gone = packet(180, 59, status="unplugged") | {"history": [row]}
        self.assertEqual(self.step(180, report=gone)["queue"][0]["codes"], ["unplugged"])
        self.step(181, report=gone)
        self.assertFalse(self.recorded)

    def test_quick_unplug_after_interrupted_does_not_announce_a_finish(self):
        self.step(0, 60)
        row = dict(start=T, end=T+5*M, end_soc="61", reason="idle")
        stopped = packet(5, 61, status="idle") | {"history": [row]}
        self.assertEqual(self.step(5, report=stopped)["queue"][0]["codes"], ["interrupted"])
        gone = packet(6, 62, status="unplugged") | {"history": [row]}
        result = self.step(6, report=gone)
        self.assertEqual(result["queue"][0]["codes"], ["unplugged"])
        self.assertEqual(result, self.step(7, report=gone))

    def test_prealert_override_never_emits_daily_target_on_deferred_unplug(self):
        first = self.step(0)
        self.step(1, response=first["offer"])
        self.assertEqual(self.step(24, 97)["queue"][0]["codes"], ["prealert"])
        row = dict(start=T, end=T+28*M, end_soc="100", reason="idle")
        stopped = packet(28, 100, status="idle") | {"history": [row], "last_charge": "charge_ended"}
        end = self.step(28, report=stopped)
        self.assertEqual(end["queue"][0]["codes"], ["target", "finished"])
        self.assertIn("100 %", end["queue"][0]["payload"]["message"])
        gone = packet(29, 100, status="unplugged") | {"history": [row]}
        result = self.step(29, report=gone)
        self.assertEqual(result["queue"][0]["codes"], ["unplugged"])
        self.assertEqual(result, self.step(30, report=gone))
        self.assertEqual(result["target"], 80)
        self.assertEqual(sum("target" in item["codes"] for item in result["queue"]), 1)

    def test_terminal_batch_does_not_use_next_level_or_edited_history(self):
        for i, changes in enumerate(({}, {"operation": "edit"}, {"excluded": True})):
            self.step(0, 76, car=str(i))
            entry = dict(start=T, end=T+4*M, end_soc="80", reason="idle") | changes
            stopped = packet(6, 79, status="unplugged") | {"history": [entry]}
            result = self.step(6, report=stopped, car=str(i))
            self.assertEqual(result["queue"][0]["codes"],
                             ["unplugged"] if changes else ["target", "finished", "unplugged"])

    def test_stale_charge_or_lost_source_alert_once_parked_silent(self):
        missing = DIAG | {"data_available": False}
        self.step(0)
        old = packet(0, 77) | {"state": "unavailable", "last_source": None, "live": None}
        self.step(9, report=old, diag=missing)
        self.assertFalse(self.recorded)
        self.assertEqual(self.step(10, report=old, diag=missing)["queue"][0]["codes"], ["offline"])
        self.step(90, report=old, diag=missing)
        self.assertFalse(self.recorded)
        parked = packet(0, 77, status="unplugged")
        self.step(0, report=parked, car="parked")
        self.assertFalse(self.step(90, report=parked, diag=missing, car="parked")["queue"])

    def test_cross_thread_atomic_and_bounded_no_retry_after_test_transport_fault(self):
        def enqueue(i):
            return alert_tick(self.path, "demo", self.p, packet(0, 77), DIAG, T)
        with ThreadPoolExecutor(4) as pool:
            result = list(pool.map(enqueue, range(8)))
        self.assertTrue(all(c == result[0] for c in result))
        def broken(*args):
            raise OSError("Uncertain test result")
        with self.assertRaises(OSError):
            alert_tick(self.path, "demo", self.p, packet(5, 80), DIAG, T + 5*M, test_sink=broken)
        self.assertEqual(len(self.step(5, 80)["queue"]), 2)
        self.assertFalse(self.recorded)
        for t in range(6, 40):
            result = self.step(t, report=packet(t, 77, start=t))
        self.assertEqual(len(result["queue"]), 20)
        with self.assertRaises(ValueError):
            self.step(0)
        with self.assertRaises(ValueError):
            self.step(40, report=packet(40, 77) | {"vehicle": "different"})


class ReplayTests(unittest.IsolatedAsyncioTestCase):
    async def test_real_collector_snapshot_and_consolidated_end(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "ledger.sqlite3"
            clock = T
            async def execute(fn, *args):
                return fn(*args)
            mapping = {k: "sensor.sample_" + k for k in ("source", "soc", "plug", "charge", "remaining")}
            config = dict(capacity_kwh=40, efficiency_percent=80, target_soc=80, max_input_kw=11)
            c = Collector(db_path=path, vehicle="one", mapping=mapping, options=policy(config, "UTC"),
                          execute=execute, now=lambda: clock)
            await c.async_start()
            p = {"notifications": default_alerts() | {"enabled": True, "recipients": [PHONE]}}
            def observe():
                return alert_tick(path, c.vehicle, p, c.report, c.diagnostics, clock)
            try:
                for t, soc, value, plug in [(0, 76, "not_in_charge", "unplugged"),
                                             (5, 76, "charge_in_progress", "plugged"),
                                             (10, 77, "charge_in_progress", "plugged"),
                                             (19, 80, "charge_ended", "unplugged")]:
                    clock = T + t*M
                    for k, v in {"source": clock.isoformat(), "soc": str(soc), "plug": plug,
                                 "charge": value}.items():
                        c.accept(mapping[k], v, clock)
                    await c.async_refresh()
                    first = observe()
                self.assertEqual(first["queue"][0]["codes"], ["prealert"])
                clock += M
                await c.async_tick()
                final = observe()
                self.assertEqual(final["queue"][0]["codes"], ["target", "finished", "unplugged"])
                self.assertEqual(observe(), final)
            finally:
                await c.async_stop()
