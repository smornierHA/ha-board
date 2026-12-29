"""Private-payload delivery contract over synthetic, disk-backed session revisions."""

from datetime import UTC, datetime, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from src.candidate.ev_charging.alerts import alert_tick, default_alerts
from src.candidate.ev_charging.detection import Reading
from src.candidate.ev_charging.supervision import supervise

T = datetime(2032, 1, 2, 8, tzinfo=UTC)
MIN = timedelta(minutes=1)
DIAGNOSTICS = {"active": True, "data_available": True}
PRESET = ["started", "finished", "prealert", "target"]


def at(minutes):
    return T + minutes * MIN


def packet(t, soc, *, start=0, aliases=(), status="charging", source=None):
    plug = "unplugged" if status == "unplugged" else "plugged"
    charge = "not_in_charge" if status in ("idle", "unplugged") else "charge_in_progress"
    row = dict(first_observed=at(start), start=at(start), location="home",
               resumed_at=[at(m) for m in aliases])
    report = dict(zone="UTC", last_soc=soc, last_source=at(t if source is None else source),
                  state=status, last_plug=plug, last_charge=charge)
    if status in ("idle", "unplugged"):
        # A declared start replaces the displayed bound, not the source identity.
        row.update(start=at(start - 1), end=at(t), end_soc=soc, reason=status)
        report["history"] = [row]
    elif status != "unavailable":
        report["live"] = row
    return report


class ContinuityTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "vehicle.sqlite3"
        self.cfg = default_alerts() | dict(enabled=True, recipients=["mobile_app_demo"],
                                          types=PRESET.copy(), private=True)
        self.preferences = {"notifications": self.cfg}

    def tick(self, minute, value, expected=(), **kw):
        # Each tick reopens SQLite as after a restart. No HA or app is contacted.
        captured = []
        report = packet(minute, value, **kw)
        result = alert_tick(self.path, "sample", self.preferences, report, DIAGNOSTICS, at(minute),
                            test_sink=lambda *args: captured.append(args))
        self.assertEqual(len(captured), int(bool(expected)), (minute, expected, captured))
        if expected:
            item = result["queue"][0]
            self.assertEqual(item["codes"], list(expected))
            self.assertEqual(item["payload"], captured[0][-1])
            self.assertNotIn("%", item["payload"]["message"])
            self.assertNotIn("sample", str(item["payload"]))
            self.assertNotIn("actions", item["payload"]["data"])
        return result

    def test_old_fragment_keys_become_one_scope_without_rewriting_queue(self):
        # Emulate three different legacy keys already accepted for the same charge.
        self.tick(0, 60, ["started"])
        self.tick(38, 72, ["started"], start=38)
        old = self.tick(60, 78, ["started", "prealert"], start=60)
        joined = self.tick(61, 78, aliases=(38, 60))
        self.assertEqual(joined["queue"], old["queue"])
        self.tick(62, 79)
        self.tick(64, 81, ["target"])
        self.tick(65, 81, ["finished"], status="unplugged", aliases=(38, 60))
        self.tick(66, 81, status="unplugged", aliases=(38, 60))
        self.tick(78, 77, ["started", "prealert"], start=78)
        self.tick(84, 80, ["target"], start=78)

    def test_first_cycle_after_repair_can_be_a_terminal_frame(self):
        self.tick(40, 78, ["started", "prealert"], start=40)
        self.tick(60, 78, status="stale", start=40, source=40)
        self.tick(65, 81, ["target", "finished"], status="unplugged", aliases=(40,))
        self.tick(66, 81, status="unplugged", source=65, aliases=(40,))

    def test_same_charge_survives_silence_reconnect_and_both_thresholds(self):
        self.tick(0, 65, ["started"])
        self.tick(12, 65, source=0, status="stale")
        self.tick(18, 65, source=0, status="unavailable")
        self.tick(25, 76, aliases=(25,))
        self.tick(45, 80, ["target"], aliases=(25, 45))
        # Never backfill an obsolete approach after a later percentage correction.
        self.tick(46, 79, aliases=(25, 45))
        self.tick(49, 80, aliases=(25, 45))
        self.tick(55, 81, ["finished"], aliases=(25, 45), status="unplugged")
        self.tick(56, 81, aliases=(25, 45), status="unplugged", source=55)

    def test_reconnect_below_goal_and_replayed_source_are_not_new_charges(self):
        self.tick(0, 68, ["started"])
        self.tick(33, 77, ["prealert"], aliases=(33,))
        self.tick(34, 76, start=30, source=30)
        self.tick(35, 77, aliases=(33,))
        self.tick(40, 80, ["target", "finished"], aliases=(33,), status="unplugged")

    def test_goal_scope_survives_import_of_old_terminal_and_next_charge(self):
        self.tick(40, 80, ["started", "target"], start=40)
        self.tick(43, 80, ["finished"], start=40, status="idle")
        self.tick(44, 80, status="unplugged", aliases=(40,))
        self.preferences["mode"] = "long_distance"
        self.tick(50, 97, ["started", "prealert"], start=50)
        self.tick(55, 100, ["target"], start=50)

    def test_replaying_old_start_does_not_prevent_current_alerts(self):
        self.tick(50, 73, aliases=(50,))
        self.tick(60, 77, ["prealert"], aliases=(50,))
        self.tick(65, 81, ["target", "finished"], aliases=(50,), status="unplugged")

    def test_supervision_slight_lead_waits_but_remains_distinct_from_future(self):
        def frame(seconds):
            return Reading(T + timedelta(seconds=seconds), T, 77,
                           "plugged", "charge_in_progress")
        pending = supervise([frame(3)], at=T, vehicle="demo")
        self.assertIsNone(pending.preview)
        self.assertIsNone(pending.soc)
        accepted = supervise([frame(3)], at=T + timedelta(seconds=3), vehicle="demo",
                             memory=pending.memory)
        self.assertEqual(accepted.soc, 77)
        self.assertEqual([x.code for x in accepted.preview.events], ["prealert"])
        rejected = supervise([frame(30)], at=at(1), vehicle="demo")
        self.assertIn("future", rejected.anomalies)
        self.assertIsNone(rejected.soc)
        # A late complementary sensor cannot make a rejected source admissible.
        bad = Reading(at(1), at(1), 81, "plugged", "charge_in_progress", source_received=T)
        rejected = supervise([bad], at=at(1), vehicle="demo")
        self.assertIn("future", rejected.anomalies)
        self.assertIsNone(rejected.soc)
