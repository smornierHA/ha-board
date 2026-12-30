"""Synthetic, disk-backed iPhone proposals. No network or Home Assistant."""

from datetime import UTC, datetime, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from src.candidate.ev_charging.alerts import alert_tick, default_alerts


def stamp(minutes):
    return datetime(2034, 3, 5, 23, 50, tzinfo=UTC) + timedelta(minutes=minutes)


def frame(t, soc, *, first=0, aliases=(), status="charging", source=None):
    row = dict(first_observed=stamp(first), start=stamp(first - 2), location="home",
               resumed_at=[stamp(a) for a in aliases])
    source = t if source is None else source
    result = dict(zone="UTC", state=status, last_soc=soc, last_source=stamp(source),
                  last_plug="unplugged" if status == "unplugged" else "plugged",
                  last_charge="charge_in_progress" if status == "charging" else "not_in_charge")
    if status in ("idle", "unplugged"):
        result["history"] = [dict(row, end=stamp(source), end_soc=soc, reason=status)]
    elif status == "charging":
        result["live"] = row
    return result


class AlertRecoveryTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.db = Path(tmp.name) / "alerts.sqlite3"
        self.profile = default_alerts() | dict(enabled=True, recipients=["mobile_app_fixture"],
                                              types=["started", "finished", "prealert", "target"])

    def check(self, t, report, *expected, since=-1, response=None):
        # Every cycle (including each reboot) reads SQLite through a new connection.
        calls = []
        diagnostics = dict(active=True, data_available=report["state"] != "unavailable")
        result = alert_tick(self.db, "sample", {"notifications": self.profile}, report,
                            diagnostics, stamp(t), response=response, since=stamp(since),
                            test_sink=lambda *args: calls.append(args))
        self.assertEqual(len(calls), int(bool(expected)), (t, expected))
        if expected:
            proposal = result["queue"][0]
            self.assertEqual(proposal["codes"], list(expected))
            self.assertEqual(proposal["payload"], calls[0][-1])
            self.assertNotIn("%", calls[0][-1]["message"])
        return result

    def test_multiple_silences_midnight_restart_and_scoped_next_charge(self):
        self.check(0, frame(0, 60), "started")
        for t in (15, 40, 65, 90, 115):
            self.check(t - 1, frame(t - 1, 60, status="unavailable"))
            self.check(t, frame(t, 60 + t // 10, aliases=range(15, t + 1, 25)))
        self.check(120, frame(120, 78, aliases=(15, 40, 65, 90, 115)), "prealert")
        # Temporary replay of just one known fragment after restart.
        self.check(121, frame(121, 78, first=115), since=121)
        self.check(122, frame(122, 79, first=115), since=121)
        self.check(126, frame(126, 80, first=115), "target", since=121)
        self.check(127, frame(127, 80, aliases=(115,)), since=121)
        self.check(129, frame(129, 80, status="unplugged"), "finished", since=121)
        self.check(130, frame(130, 80, status="unplugged", first=115), since=121)
        self.check(140, frame(140, 77, first=140), "started", "prealert", since=121)
        self.check(145, frame(145, 80, first=140), "target", since=121)
        final = self.check(146, frame(146, 80, first=140, status="unplugged"), "finished", since=121)
        self.assertEqual(len(final["queue"]), 7)

    def test_manual_end_is_silent_and_cancels_the_session_and_offer(self):
        self.profile["types"].extend(["unplugged", "offline", "override"])
        self.check(0, frame(0, 75), "started")
        prior = self.check(5, frame(5, 77), "prealert")
        self.assertTrue(prior["offer"])
        manual = frame(6, 77, status="unplugged", source=4)
        manual["manual_end"] = {"end": stamp(6).isoformat(), "end_soc": 78, "approximate": True}
        manual["history"][0]["end_declared"] = stamp(6)
        ended = self.check(7, manual, response=prior["offer"])
        self.assertEqual(ended["reply"], "refused")
        self.assertIsNone(ended["offer"])
        self.assertEqual(ended["queue"], prior["queue"])
        self.check(8, frame(8, 80, source=5), since=7)
        self.check(9, frame(9, 80), since=7)
        self.check(10, frame(10, 80, status="unplugged"), since=7)
        self.check(30, frame(30, 78, status="unavailable"), since=7)
        self.check(31, frame(31, 75, first=31), "started", since=7)
        self.check(36, frame(36, 80, first=31), "target", since=7)

    def test_deferred_terminal_from_before_boot_never_dispatched(self):
        initial = self.check(0, frame(0, 75), "started")
        stop = frame(5, 80, status="unplugged")
        self.check(6, dict(stop, deferred=["pending"]), since=6)
        self.check(7, stop, since=6)
        replay = self.check(8, dict(stop, last_source=stamp(8)), since=6)
        self.assertEqual(replay["queue"], initial["queue"])
        self.check(9, frame(9, 75, first=9), "started", since=6)

    def test_no_historical_start_threshold_or_offline_on_boot(self):
        self.profile["types"].append("offline")
        prior = self.check(4, frame(4, 78, source=4), since=4)
        self.assertEqual(prior["queue"], [])
        self.check(5, frame(5, 78), since=4)
        self.check(6, frame(6, 80), "target", since=4)
        self.check(20, frame(20, 80, status="unavailable"), since=20)
        self.check(25, frame(25, 80, status="unavailable"), since=20)
        self.check(26, frame(26, 80, aliases=(26,)), since=20)
        self.check(40, frame(40, 80, status="unavailable"), "offline", since=20)

    def test_muted_interruption_waits_for_explicit_end_even_after_reboot(self):
        self.check(0, frame(0, 69), "started")
        idle = frame(5, 71, status="idle")
        self.check(5, idle)
        self.check(20, frame(20, 71, status="unavailable"), since=20)
        gone = dict(idle, state="unplugged", last_plug="unplugged", last_source=stamp(21))
        self.check(21, gone, "finished", since=20)
        self.check(22, gone, since=20)

    def test_recent_interruption_on_boot_does_not_hide_a_new_unplug(self):
        self.check(0, frame(0, 68), "started")
        idle = frame(3, 70, status="idle")
        self.check(3, idle)
        self.check(4, idle, since=4)
        gone = dict(idle, state="unplugged", last_plug="unplugged", last_source=stamp(6))
        self.check(6, gone, "finished", since=4)
        self.check(7, gone, since=4)

    def test_muted_interruption_followed_by_resume_preserves_scope(self):
        self.check(0, frame(0, 77), "started", "prealert")
        self.check(2, frame(2, 78, status="idle"))
        self.check(3, frame(3, 78, aliases=(3,)))
        self.check(7, frame(7, 80, first=3, status="unplugged"), "target", "finished")
