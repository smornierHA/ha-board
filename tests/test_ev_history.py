"""Temporary, synthetic histories only."""

from datetime import datetime, timedelta, UTC
from decimal import Decimal as D
from io import StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from zoneinfo import ZoneInfo

from src.candidate.ev_charging.history import History
from src.candidate.ev_charging.import_history import run
from src.candidate.ev_charging.report import Evidence
from src.candidate.ev_charging.pricing import Tariff


T = datetime(2032, 4, 9, 12, tzinfo=UTC)
MIN = timedelta(minutes=1)
RATE = Tariff(T, D(".30"))
HOME = Evidence(T + MIN * 5, "home")
MAP = {field: "sensor.example_" + field for field in ("soc", "source", "charge", "plug")}
PERIOD = dict(as_of=T + 120 * MIN, zone=ZoneInfo("Europe/Paris"))
OPTIONS = dict(**PERIOD, mapping=MAP, capacity_kwh=40, efficiency=D(".80"), target_soc=85,
               tariffs=(RATE,), max_input_kw=11, vehicle="a")
MANUAL = dict(start=T, end=T + 20 * MIN, start_soc=40, end_soc=44,
              location="home", capacity_kwh=40, efficiency=D(".80"),
              tariffs=[dict(since=T, eur_per_kwh=D(".30"))])


def packet(minute, level, state, plug="plugged"):
    stamp = T + MIN * minute
    fields = dict(source=stamp.isoformat(), soc=str(level), charge=state, plug=plug)
    return [dict(entity_id=MAP[k], state=v, last_updated=(stamp + timedelta(seconds=5)).isoformat())
            for k, v in fields.items()]


IDLE = packet(0, 40, "not_in_charge", "unplugged")
START = packet(5, 40, "charge_in_progress")
NEXT = packet(10, 42, "charge_in_progress")
END = packet(15, 44, "charge_ended")
ALL = [IDLE, START, NEXT, END]


class HistoryTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "demo.db"

    def test_restart_and_overlapping_replays_keep_one_quote(self):
        with History(self.path) as db:
            running = db.import_states(**(OPTIONS | {"as_of": T + 11 * MIN}),
                                       states=ALL[:3], evidence=(HOME,))
            self.assertEqual(running["live"]["quote"]["euros"], D(".30"))
            self.assertFalse(running["history"])
        with History(self.path) as db:
            finished = db.import_states(**OPTIONS, states=[NEXT, END])
            one, = finished["history"]
            self.assertEqual(one["duration_seconds"], 600)
            self.assertFalse(one["partial"])
            self.assertEqual(finished["totals"]["month"]["euros"], D(".60"))
            replayed = db.import_states(**(OPTIONS | {"tariffs": (Tariff(T, 2),)}),
                                        states=ALL[::-1])
            self.assertFalse(replayed["conflicts"])
            self.assertEqual(replayed["history"], finished["history"])
            self.assertEqual(replayed["totals"]["month"]["euros"], D(".60"))
            self.assertEqual(len(db.audit("a", one["reference"])), 1)

    def test_intermediate_meter_is_not_a_final_reading(self):
        with History(self.path) as db:
            interim = Evidence(HOME.start, "home", D(".8"))
            db.import_states(**(OPTIONS | {"as_of": T + 11 * MIN}),
                             states=ALL[:3], evidence=(interim,))
            closed = db.import_states(**OPTIONS, states=END)
            self.assertEqual(closed["history"][0]["location"], "home")
            self.assertEqual(closed["history"][0]["quote"]["energy_source"], "estimated")
            self.assertEqual(closed["totals"]["year"]["grid_kwh"], D(2))

    def test_outage_cancels_live_projection(self):
        offline = dict(entity_id=MAP["source"], state="unavailable",
                       last_updated=(T + 12 * MIN).isoformat())
        with History(self.path) as db:
            result = db.import_states(**(OPTIONS | {"as_of": T + 13 * MIN}),
                                      states=[*ALL[:3], offline])
            self.assertEqual(result["state"], "unavailable")
            self.assertIsNone(result["live"])
            self.assertFalse(result["history"])

    def test_pause_resume_after_database_reopening(self):
        pause = packet(10, 42, "waiting_for_current_charge")
        resume = packet(15, 42, "charge_in_progress")
        finish = packet(20, 44, "not_in_charge", "unplugged")
        with History(self.path) as db:
            db.import_states(**(OPTIONS | {"as_of": T + 11 * MIN}), states=[IDLE, START, pause],
                             evidence=(HOME,))
        with History(self.path) as db:
            result = db.import_states(**OPTIONS, states=[pause, resume, finish])
            self.assertEqual(result["totals"]["week"]["euros"], D(".60"))
            self.assertEqual(result["totals"]["week"]["complete_count"], 1)

    def test_public_and_second_vehicle(self):
        with History(self.path) as db:
            receipt = Evidence(HOME.start, "public", D("2.7"), D("1.45"))
            public = db.import_states(**OPTIONS, states=ALL, evidence=(receipt,))
            self.assertEqual(public["totals"]["month"]["euros"], D("1.45"))
            other = db.import_states(**(OPTIONS | {"vehicle": "b"}), states=ALL)
            self.assertIsNone(other["totals"]["month"]["euros"])
            self.assertEqual(db.report("a", **PERIOD)["totals"]["year"]["grid_kwh"], D("2.7"))

    def test_terminal_soc_arrives_after_charge_status_in_another_batch(self):
        closing = [item for item in END if item["entity_id"] != MAP["soc"]]
        level = dict(entity_id=MAP["soc"], state="44",
                     last_updated=(T + 15 * MIN + timedelta(seconds=10)).isoformat())
        with History(self.path) as db:
            at = T + 15 * MIN + timedelta(seconds=6)
            pending = db.import_states(**(OPTIONS | {"as_of": at}), states=ALL[:3] + [closing],
                                       evidence=(HOME,))
            self.assertEqual(len(pending["deferred"]), 1)
            self.assertFalse(pending["history"])
        with History(self.path) as db:
            result = db.import_states(**OPTIONS, states=[level])
            self.assertEqual(result["totals"]["month"]["euros"], D(".60"))
            self.assertFalse(result["deferred"])

    def test_deferred_terminal_evidence_survives_restart_but_never_prices_live_session(self):
        terminal = Evidence(HOME.start, "public", D("2.7"), D("1.45"))
        cutoff = OPTIONS | {"as_of": T + 15 * MIN + timedelta(seconds=7)}
        with History(self.path) as db:
            delayed = db.import_states(**cutoff, states=ALL, evidence=(terminal,))
            self.assertEqual(len(delayed["deferred"]), 1)
            self.assertFalse(delayed["history"])
        with History(self.path) as db:
            live = db.import_states(**(OPTIONS | {"as_of": T + 11 * MIN}), states=[])
            self.assertEqual(live["live"]["quote"]["energy_source"], "estimated")
            self.assertIsNone(live["live"]["quote"]["euros"])
            with self.assertRaisesRegex(ValueError, "Conflicting evidence"):
                db.import_states(**cutoff, states=[], evidence=(Evidence(HOME.start, "public", 9),))
            stored = db.import_states(**OPTIONS, states=[])
            item, = stored["history"]
            self.assertEqual((item["metered_kwh"], item["receipt_eur"]), ("2.7", "1.45"))
            self.assertEqual(stored["totals"]["month"]["grid_kwh_by_source"], {"meter": D("2.7")})
            self.assertEqual(stored["totals"]["month"]["euros_by_source"], {"receipt": D("1.45")})
            self.assertFalse(stored["deferred"])

    def test_late_terminal_soc_flags_first_import_without_rewriting_it(self):
        closing = [item for item in END if item["entity_id"] != MAP["soc"]]
        with History(self.path) as db:
            first = db.import_states(**OPTIONS, states=ALL[:3] + [closing], evidence=(HOME,))
            self.assertEqual(first["totals"]["month"]["euros"], D(".30"))
            original, = first["history"]
            replay = db.import_states(**OPTIONS, states=ALL)
            self.assertEqual(replay["conflicts"], [original["reference"]])
            self.assertEqual(replay["last_soc"], 44)
            self.assertEqual(replay["history"], [original])
            self.assertEqual(db.audit("a", original["reference"]), [original])

    def test_late_start_soc_or_completeness_flags_original(self):
        start = [item for item in START if item["entity_id"] != MAP["soc"]]
        earlier = packet(0, 39, "not_in_charge", "unplugged")
        with History(self.path) as db:
            first = db.import_states(**OPTIONS, states=[earlier, start, NEXT, END])
            replay = db.import_states(**OPTIONS, states=[START])
            self.assertEqual(replay["conflicts"], [first["history"][0]["reference"]])
            self.assertEqual(replay["history"], first["history"])
            other = OPTIONS | {"vehicle": "b"}
            partial = db.import_states(**other, states=ALL[1:])
            replay = db.import_states(**other, states=ALL)
            self.assertEqual(replay["conflicts"], [partial["history"][0]["reference"]])
            self.assertEqual(replay["history"], partial["history"])

    def test_manual_completion_persists_despite_replay_with_new_settings(self):
        with History(self.path) as db:
            old = db.import_states(**OPTIONS, states=ALL[1:])["history"][0]
            self.assertTrue(old["partial"])
            ref = old["reference"]
            db.revise("a", ref, 1, "edit", partial=False, start=T, start_soc=39, location="home")
            db.revise("a", ref, 2, "exclude")
            excluded = db.import_states(**OPTIONS, states=ALL)
            self.assertEqual(excluded["totals"]["week"]["complete_count"], 0)
            self.assertTrue(excluded["history"][0]["excluded"])
        with History(self.path) as db:
            db.revise("a", ref, 3, "restore")
            stored = db.report("a", **PERIOD)
            self.assertEqual(stored["totals"]["week"]["euros"], D(".75"))
            self.assertEqual(stored["history"][0]["duration_seconds"], 900)
            self.assertEqual([r["operation"] for r in db.audit("a", ref)],
                             ["import", "edit", "exclude", "restore"])

    def test_no_double_count_on_shifted_partial_import(self):
        with History(self.path) as db:
            db.add("a", **MANUAL)
            result = db.import_states(**OPTIONS, states=ALL)
            self.assertEqual(len(result["conflicts"]), 1)
            self.assertEqual(result["totals"]["month"]["euros"], D(".60"))
            self.assertEqual(len(result["history"]), 1)

    def test_manual_overlap_rollback_and_stale_edits(self):
        with History(self.path) as db:
            ref = db.add("a", **MANUAL)
            with self.assertRaises(ValueError):
                db.add("a", **(MANUAL | {"start": HOME.start}))
            self.assertEqual(len(db.report("a", **PERIOD)["history"]), 1)
            db.revise("a", ref, 1, "edit", receipt_eur=3)
            with self.assertRaises(ValueError):
                db.revise("a", ref, 1, "exclude")
            with self.assertRaises(ValueError):
                db.revise("a", ref, 2, "edit", end_soc=25)
            self.assertEqual(len(db.audit("a", ref)), 2)
            self.assertEqual(db.report("a", **PERIOD)["totals"]["week"]["euros"], 3)

    def test_restore_cannot_overlap_another_active_row(self):
        with History(self.path) as db:
            ref = db.add("a", **MANUAL)
            db.revise("a", ref, 1, "exclude")
            db.add("a", **(MANUAL | {"start": HOME.start}))
            with self.assertRaises(ValueError):
                db.revise("a", ref, 2, "restore")
            self.assertEqual(len(db.audit("a", ref)), 2)

    def test_conflicting_input_rolled_back_and_no_raw_mapping_retained(self):
        with History(self.path) as db:
            with self.assertRaises(ValueError):
                db.import_states(**OPTIONS, states=[START, packet(5, 42, "charge_in_progress")])
            self.assertEqual(db.db.execute("SELECT COUNT(*) FROM ev_events").fetchone()[0], 0)
            db.import_states(**OPTIONS, states=ALL)
        self.assertNotIn(b"sensor.example", self.path.read_bytes())

    def test_cli_pipeline(self):
        args = dict(OPTIONS, zone="Europe/Paris", as_of=PERIOD["as_of"].isoformat(), states=ALL,
                    efficiency=.8, tariffs=[{"since": T.isoformat(), "eur_per_kwh": .30}],
                    evidence=[{"start": HOME.start.isoformat(), "location": "home"}])
        result = run(StringIO(json.dumps(args)), self.path)
        self.assertEqual(result["totals"]["year"]["euros"], D(".60"))
        ref = result["history"][0]["reference"]
        action = {"operation": "exclude", "vehicle": "a", "reference": ref, "expected_revision": 1}
        self.assertTrue(run(StringIO(json.dumps(action)), self.path)["excluded"])
        action = {"operation": "audit", "vehicle": "a", "reference": ref}
        self.assertEqual(len(run(StringIO(json.dumps(action)), self.path)), 2)

    @staticmethod
    def delayed_end(seconds=9, level="44"):
        stamp = T + 15 * MIN + timedelta(seconds=5)
        closing = [item for item in END if item["entity_id"] != MAP["soc"]]
        soc = dict(entity_id=MAP["soc"], state=level, last_updated=stamp + timedelta(seconds=seconds))
        return stamp, closing, soc

    def test_terminal_soc_nine_seconds_later_in_single_import(self):
        stamp, closing, soc = self.delayed_end()
        with History(self.path) as db:
            report = db.import_states(**OPTIONS, states=[IDLE, START, NEXT, closing, soc], evidence=(HOME,))
            entry, = report["history"]
            self.assertEqual((entry["start_soc"], entry["end_soc"]), ("40", "44"))
            self.assertEqual(report["totals"]["month"]["euros"], D(".60"))
            self.assertEqual(entry["revision"], 1)

    def test_terminal_soc_after_initial_close_reprices_once_with_frozen_policy(self):
        stamp, _, soc = self.delayed_end()
        # A terminal frame explicitly repeated the previous percentage, so it
        # could already have been priced at the end of the normal 8 s window.
        closing = packet(15, 42, "charge_ended")
        with History(self.path) as db:
            first = db.import_states(**(OPTIONS | {"as_of": stamp + timedelta(seconds=8)}),
                                     states=ALL[:3] + [closing], evidence=(HOME,))
            old, = first["history"]
            self.assertEqual(old["end_soc"], "42")
        with History(self.path) as db:
            now = stamp + timedelta(seconds=9)
            changed = OPTIONS | {"as_of": now, "efficiency": D(".50"), "tariffs": (Tariff(T, 2),)}
            fixed = db.import_states(**changed, states=[soc])
            row, = fixed["history"]
            self.assertFalse(fixed["conflicts"])
            self.assertEqual(fixed["totals"]["month"]["euros"], D(".60"))
            self.assertEqual((row["end_soc"], row["revision"]), ("44", 2))
            self.assertEqual(row["tariffs"], old["tariffs"])
            self.assertEqual(row["efficiency"], old["efficiency"])
            self.assertEqual(row["operation"], "consolidate")
            audit = db.audit("a", row["reference"])
            self.assertEqual(audit, [old, row])
            replay = db.import_states(**OPTIONS, states=ALL[:3] + [closing, soc])
            self.assertFalse(replay["conflicts"])
            self.assertEqual(replay["history"], [row])
            db.revise("a", row["reference"], 2, "edit", receipt_eur=3)
            edited = db.import_states(**OPTIONS, states=[])
            self.assertFalse(edited["conflicts"])
            self.assertEqual(edited["totals"]["month"]["euros"], 3)

    def test_terminal_soc_nine_seconds_later_during_restart(self):
        stamp, closing, soc = self.delayed_end()
        with History(self.path) as db:
            wait = db.import_states(**(OPTIONS | {"as_of": stamp}),
                                    states=ALL[:3] + [closing], evidence=(HOME,))
            self.assertEqual(len(wait["deferred"]), 1)
            interim = db.import_states(**(OPTIONS | {"as_of": stamp + timedelta(seconds=8)}),
                                       states=[])
            self.assertEqual(interim["deferred"], wait["deferred"])
            self.assertFalse(interim["history"])
        with History(self.path) as db:
            final = db.import_states(**(OPTIONS | {"as_of": soc["last_updated"]}), states=[soc])
            self.assertFalse(final["deferred"])
            self.assertEqual(final["totals"]["month"]["euros"], D(".60"))
            self.assertEqual(final["history"][0]["revision"], 1)

    def test_terminal_soc_complements_receipt_without_overwriting_manual_edits(self):
        stamp, closing, soc = self.delayed_end()
        evidence = Evidence(HOME.start, "public", D("2.7"), D("1.45"))
        with History(self.path) as db:
            stored = db.import_states(**OPTIONS, states=ALL[:3] + [closing], evidence=(evidence,))
            fixed = db.import_states(**OPTIONS, states=[soc])
            entry, = fixed["history"]
            self.assertEqual(entry["end_soc"], "44")
            self.assertEqual((entry["metered_kwh"], entry["receipt_eur"]), ("2.7", "1.45"))
            self.assertEqual(fixed["totals"]["month"]["euros"], D("1.45"))
            other = OPTIONS | {"vehicle": "b"}
            ref = stored["history"][0]["reference"]
            db.import_states(**other, states=ALL[:3] + [closing], evidence=(HOME,))
            db.revise("b", ref, 1, "edit", end_soc=43)
            conflict = db.import_states(**other, states=[soc])
            self.assertEqual(conflict["conflicts"], [ref])
            self.assertEqual(conflict["history"][0]["end_soc"], 43)
            self.assertEqual(conflict["totals"]["month"]["euros"], D(".45"))

    def test_terminal_soc_never_crosses_next_cycle_or_absorbs_a_peak(self):
        with History(self.path) as db:
            for i, (delay, level, next_cycle) in enumerate(((31, "44", False), (9, "100", False),
                                                            (9, "44", True))):
                stamp, closing, soc = self.delayed_end(delay, level)
                opts = OPTIONS | {"vehicle": f"v{i}"}
                db.import_states(**opts, states=ALL[:3] + [closing], evidence=(HOME,))
                extra = [soc]
                if next_cycle:
                    extra.append(dict(entity_id=MAP["source"], state=(stamp + timedelta(seconds=3)).isoformat(),
                                      last_updated=soc["last_updated"]))
                result = db.import_states(**opts, states=extra)
                self.assertEqual(result["totals"]["month"]["euros"], D(".30"))
                self.assertEqual(result["history"][0]["revision"], 1)

    def test_terminal_soc_stays_unchanged_when_no_further_event_arrives(self):
        stamp, closing, _ = self.delayed_end()
        with History(self.path) as db:
            pending = db.import_states(**(OPTIONS | {"as_of": stamp + timedelta(seconds=29)}),
                                       states=ALL[:3] + [closing], evidence=(HOME,))
            self.assertFalse(pending["history"])
        with History(self.path) as db:
            closed = db.import_states(**(OPTIONS | {"as_of": stamp + timedelta(seconds=30)}),
                                      states=[])
            self.assertFalse(closed["deferred"])
            self.assertEqual(closed["totals"]["month"]["euros"], D(".30"))
            self.assertEqual(closed["history"][0]["end_soc"], "42")

    def test_late_level_never_reactivates_an_excluded_session(self):
        _, closing, soc = self.delayed_end()
        with History(self.path) as db:
            first = db.import_states(**OPTIONS, states=ALL[:3] + [closing], evidence=(HOME,))
            ref = first["history"][0]["reference"]
            db.revise("a", ref, 1, "exclude")
            result = db.import_states(**OPTIONS, states=[soc])
            self.assertEqual(result["conflicts"], [ref])
            self.assertEqual(result["history"][0]["revision"], 2)
            self.assertTrue(result["history"][0]["excluded"])
            self.assertEqual(result["totals"]["month"]["complete_count"], 0)

    def test_last_level_after_an_explicit_unplug_inclusive_at_grace_limit(self):
        stamp, closing, soc = self.delayed_end(30)
        unplug = [row | {"state": "unplugged"} if row["entity_id"] == MAP["plug"] else row
                  for row in closing]
        with History(self.path) as db:
            report = db.import_states(**OPTIONS, states=ALL[:3] + [unplug, soc], evidence=(HOME,))
            entry, = report["history"]
            self.assertEqual(entry["reason"], "unplugged")
            self.assertEqual(entry["end_soc"], "44")
            self.assertEqual(report["totals"]["month"]["euros"], D(".60"))
