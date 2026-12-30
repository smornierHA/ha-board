"""Intermittent OEM telemetry, fictitious dates, tariffs and capacities only."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal as D
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from zoneinfo import ZoneInfo

from src.candidate.ev_charging.history import History
from src.candidate.ev_charging.pricing import Tariff
from src.candidate.ev_charging.report import Evidence


T = datetime(2032, 5, 4, 8, tzinfo=UTC)
MIN = timedelta(minutes=1)
SEC = timedelta(seconds=1)
MAP = {k: "sensor.demo_" + k for k in ("source", "soc", "plug", "charge")}
PARAM = dict(vehicle="demo", mapping=MAP, zone=ZoneInfo("UTC"), capacity_kwh=40,
             efficiency=D(".80"), target_soc=85, tariffs=(Tariff(T, D(".30")),), max_input_kw=11)
DECLARED = dict(first=(T+4*MIN).isoformat(), declared=(T+3*MIN).isoformat(),
                level=40, home_at=(T+MIN).isoformat())


def packet(n, level, *, lead=-1, charging=True, connected=True):
    clock = T + n * MIN
    fields = dict(source=clock.isoformat(), soc=str(level), plug="plugged" if connected else "unplugged",
                  charge="charge_in_progress" if charging else "not_in_charge")
    return [dict(entity_id=MAP[field], state=value, last_updated=clock - lead * SEC)
            for field, value in fields.items()]


START = packet(0, 40, charging=False, connected=False) + packet(4, 41)
RESUME = packet(61, 49) + packet(68, 50, lead=2.613) + packet(83, 52)


class SilenceTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "sample.sqlite3"

    def run_at(self, n, rows=(), **kw):
        with History(self.path) as db:
            return db.import_states(**PARAM, states=rows, as_of=T+n*MIN, **kw)

    def declare(self, **kw):
        self.path.with_suffix(".origin.json").write_text(json.dumps(DECLARED | kw))

    def test_lead_waits_then_retries_on_original_clock(self):
        rows = START + packet(9, 42, lead=5)
        pending = self.run_at(8.95, rows)
        self.assertEqual(pending["last_soc"], 41)
        self.assertEqual(pending["retry_source"], T+9*MIN)
        done = self.run_at(9)
        self.assertEqual(done["last_soc"], 42)
        self.assertEqual(done["last_received"], T+9*MIN-5*SEC)
        self.assertEqual(self.run_at(15, packet(14, 43, lead=5.1))["last_soc"], 42)

    def test_parked_delayed_and_offline(self):
        self.assertEqual(self.run_at(60, START[:4])["tracking"], "parked")
        self.declare()
        charging = self.run_at(61, START[4:])
        self.assertEqual(charging["tracking"], "delayed")
        self.assertEqual(charging["live"]["quote"]["euros"], D(".15"))
        outage = dict(entity_id=MAP["source"], state="unavailable", last_updated=T+62*MIN)
        offline = self.run_at(63, [outage])
        self.assertEqual(offline["tracking"], "offline")
        self.assertIsNone(offline["live"])
        self.assertEqual(offline["last_live"]["quote"]["euros"], D(".15"))

    def test_delayed_clock_and_recovery_price_one_session(self):
        self.declare()
        live = self.run_at(86, START + RESUME)["live"]
        self.assertTrue(live["start_estimated"])
        self.assertEqual((live["location_source"], live["observed_soc"]), ("zone", 41))
        self.assertEqual(len(live["gaps"]), 2)
        self.assertEqual((live["quote"]["grid_kwh"], live["quote"]["euros"],
                          live["to_target"]["euros"]), (6, D("1.80"), D("4.95")))
        end = packet(108, 54, charging=False, connected=False)
        for _ in range(3):
            result = self.run_at(110, end)
            self.assertFalse(result["conflicts"])
            self.assertEqual(result["totals"]["month"]["euros"], D("2.10"))
            [session] = result["history"]
            self.assertEqual(session["duration_seconds"], 105*60)
            self.assertEqual(session["first_observed"], DECLARED["first"])
            self.assertEqual(session["revision"], 1)

    def test_source_alone_does_not_replace_open_estimate_or_its_observed_time(self):
        self.declare()
        live = self.run_at(86, START + RESUME)["live"]
        rows = [dict(entity_id=MAP["source"], state="unavailable", last_updated=T+90*MIN),
                dict(entity_id=MAP["source"], state=(T+95*MIN).isoformat(), last_updated=T+95*MIN)]
        for batch in (rows, (), rows):
            report = self.run_at(500, batch)
            self.assertEqual(report["session_status"], "unavailable")
            self.assertFalse(report["live"] or report["history"])
            self.assertEqual(report["last_live"]["last"], live["last"])
            self.assertEqual(report["last_live"]["quote"], live["quote"])
        with History(self.path) as db:
            [saved] = db.db.execute("SELECT document FROM ev_provisional")
            self.assertEqual(D(json.loads(saved[0])["quote"]["euros"]), D("1.80"))

    def test_legacy_split_records_archived_once_even_when_clock_added_a_point(self):
        # Install two untouched older imports, one ending before a newly valid point.
        for minute, soc in [(4, 41), (61, 49)]:
            with History(":memory:") as old:
                [part] = old.import_states(**PARAM, as_of=T+(minute+301)*MIN,
                                           states=packet(minute, soc)+packet(minute+300, soc))["history"]
            with History(self.path) as db:
                part["revision"] = 0
                db._save("demo", part, "import")
                db.db.commit()
        self.declare()
        for _ in range(2):
            r = self.run_at(85, START + RESUME)
            self.assertFalse(r["history"] or r["live_conflict"] or r["conflicts"])
            self.assertEqual(r["live"]["quote"]["euros"], D("1.8"))
        with History(self.path) as db:
            self.assertEqual(db.db.execute("SELECT COUNT(*) FROM ev_events").fetchone()[0], 20)
            self.assertEqual(db.db.execute("SELECT COUNT(*) FROM ev_revisions").fetchone()[0], 4)
            with self.assertRaises(ValueError):
                db.revise("demo", part["reference"], 2, "restore")
        for _ in range(3):
            closed = self.run_at(90, packet(88, 52, charging=False))
            [session] = closed["history"]
            self.assertEqual(session["revision"], 3)
            self.assertFalse(closed["conflicts"])
            self.assertEqual(closed["totals"]["month"]["euros"], D("1.8"))

    def test_inconsistent_declaration_or_old_gps_never_implies_home(self):
        for data in (dict(level=39), dict(home_at=(T-30*MIN).isoformat()), dict(first=T.isoformat())):
            self.declare(**data)
            row = self.run_at(86, START+RESUME)["live"]
            self.assertIsNone(row["quote"]["euros"])
            self.assertEqual(row["location"], "unknown")

    def test_explicit_public_has_priority_and_zone_survives_restart(self):
        self.declare()
        self.run_at(6, START, evidence=(Evidence(T+4*MIN, "public"),))
        live = self.run_at(86, RESUME)["live"]
        self.assertEqual(live["location"], "public")
        self.assertIsNone(live["quote"]["euros"])
        self.assertIsNone(live["to_target"]["euros"])
        self.run_at(90, packet(89, 52, connected=False, charging=False))
        self.run_at(95, packet(94, 52), evidence=(Evidence(T+94*MIN, "home", location_source="zone"),))
        self.assertEqual(self.run_at(96)["live"]["location_source"], "zone")

    def test_unplug_without_timestamp_prevents_join(self):
        lost = dict(entity_id=MAP["plug"], state="unplugged", last_updated=T+25*MIN)
        r = self.run_at(86, START + [lost] + RESUME)
        self.assertEqual(r["live"]["start_soc"], 49)
        self.assertEqual(r["history"][0]["end_soc"], "41")

    def test_false_full_after_gap_not_billed(self):
        self.declare()
        r = self.run_at(170, START+packet(168, 100))
        self.assertFalse(r["live"])
        self.assertTrue(r["anomalies"])
        self.assertIsNone(r["totals"]["month"]["euros"])
