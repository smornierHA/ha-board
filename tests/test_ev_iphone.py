"""Dry runs on synthetic data. No credentials, Home Assistant or mobile app."""

from dataclasses import replace
from datetime import UTC, datetime, timedelta
import json
import unittest

from scripts.build_ev_collector import members
from src.candidate.ev_charging.detection import Reading
from src.candidate.ev_charging.iphone_preview import Access, iphone_tick
from src.candidate.ev_charging.supervision import Check, Context, Settings


T = datetime(2034, 8, 1, 10, tzinfo=UTC)
M = timedelta(minutes=1)
ACCESS = Access(enabled=True, unlocked=True, can_plan=True)
HOME = Context(location="home", location_at=T, trip_action_supported=True)


def sample(offset, level, plug="plugged", charge="charge_in_progress"):
    when = T + offset * M
    return Reading(when, when, level, plug, charge)


ROWS = [sample(-5, 76), sample(0, 77)]


def run(rows=ROWS, offset=0, previous=None, access=ACCESS, context=HOME, **kwargs):
    memory = None if previous is None else json.loads(json.dumps(previous.memory))
    return iphone_tick(rows, at=T+offset*M, slot=1, access=access, context=context,
                       memory=memory, **kwargs)


def button(screen):
    return screen.payload["data"]["actions"][0]["action"]


class IPhonePreviewTests(unittest.TestCase):
    def test_not_in_either_collector_edition(self):
        for maison in (False, True):
            self.assertFalse(any(path.endswith("iphone_preview.py") for path in members(maison)))

    def test_disabled_and_muted_events_are_not_backfilled(self):
        for result in (iphone_tick(ROWS, at=T, slot=1, context=HOME),
                       run(settings=Settings(notifications_enabled=False)),
                       run(settings=Settings(muted=frozenset({"prealert"})))):
            self.assertIsNone(result.payload)
            self.assertIsNone(result.memory["offer"])
            self.assertIsNone(run(previous=result).payload)

    def test_grouped_and_redacted_on_locked_screen(self):
        cold = replace(HOME, celsius=-2, temperature_at=T, home_since=T-25*M)
        rows = [sample(0, 9, "unplugged", "not_in_charge")]
        locked = run(rows, context=cold, access=Access(enabled=True))
        self.assertEqual(locked.codes, ("critical", "cold", "home_unplugged"))
        self.assertNotIn("%", locked.payload["message"])
        self.assertNotIn("domicile", locked.payload["message"])
        self.assertIsNone(run(rows, previous=locked, context=cold).payload)
        full = run(rows, context=cold)
        self.assertEqual(len(full.payload["message"].splitlines()), 3)
        self.assertIn("Simulation", full.payload["title"])
        self.assertEqual(set(full.payload), {"title", "message", "data"})
        self.assertNotIn("actions", full.payload["data"])
        self.assertNotIn("domicile", json.dumps(full.memory))

    def test_restore_and_consume_once_without_changing_original_context(self):
        first = run()
        self.assertEqual(first.codes, ("prealert",))
        self.assertTrue(first.payload["data"]["actions"][0]["authenticationRequired"])
        tap = button(first)
        waiting = run(offset=1, previous=first)
        self.assertIsNone(waiting.payload)
        frozen = json.dumps(waiting.memory)
        accepted = run(offset=4, previous=waiting, response=tap)
        self.assertEqual(accepted.reply, "simulated")
        self.assertEqual(accepted.new_plan.mode, "long_distance")
        self.assertEqual(HOME.mode, "daily")
        self.assertEqual(json.dumps(waiting.memory), frozen)
        self.assertEqual(run(offset=4, previous=accepted, response=tap).reply, "refused")

    def test_expired_unknown_or_other_slot(self):
        first = run()
        for minute, tap in ((5, button(first)), (0, "wrong")):
            result = run(offset=minute, previous=first, response=tap)
            self.assertEqual(result.reply, "refused")
            self.assertIsNone(result.new_plan)
        other = iphone_tick(ROWS, at=T, slot=2, context=HOME, access=ACCESS)
        self.assertNotEqual(button(first), button(other))
        self.assertEqual(run(previous=first, response=button(other)).reply, "refused")
        with self.assertRaises(ValueError):
            iphone_tick(ROWS, at=T, slot=2, memory=first.memory)

    def test_revalidate_context_and_permission_at_tap(self):
        first = run()
        for context in (
            replace(HOME, location="unknown"), replace(HOME, location="public"),
            replace(HOME, location_at=T-9*M), replace(HOME, location_at=T+2*M),
            replace(HOME, manual_intervention=True), replace(HOME, mode="manual"),
            replace(HOME, trip_action_supported=False), replace(HOME, check=Check("stop", T))
        ):
            with self.subTest(context=context):
                result = run(offset=1, context=context, previous=first, response=button(first))
                self.assertEqual(result.reply, "refused")
                self.assertIsNone(result.memory["offer"])
        for access in (Access(), replace(ACCESS, unlocked=False), replace(ACCESS, can_plan=False)):
            self.assertEqual(run(offset=1, previous=first, access=access,
                                 response=button(first)).reply, "refused")

    def test_new_packet_invalidates_offer_when_not_confirmed(self):
        first = run()
        for row in (sample(1, 77, "unplugged", "not_in_charge"),
                    sample(1, 77, "plugged", "waiting_for_current_charge"),
                    sample(1, 100), sample(1, 77, None), sample(1, None)):
            result = run(ROWS+[row], 1, previous=first, response=button(first))
            self.assertEqual(result.reply, "refused")
            self.assertIsNone(result.new_plan)

    def test_wrong_session_and_stale_or_rewound_sensor(self):
        first = run()
        restart = ROWS + [sample(1, 77, "unplugged", "not_in_charge"), sample(2, 77)]
        for rows in (restart, ROWS[:1], []):
            result = run(rows, 2, previous=first, response=button(first))
            self.assertEqual(result.reply, "refused")
        old = run([sample(-9, 77)])
        self.assertEqual(run([sample(-9, 77)], 1, previous=old,
                             response=button(old)).reply, "refused")

    def test_updated_settings_revoke_the_offer(self):
        first = run()
        for settings in (Settings(notifications_enabled=False), Settings(daily=81),
                         Settings(long_distance=99), Settings(muted=frozenset({"prealert"}))):
            self.assertEqual(run(offset=1, previous=first, settings=settings,
                                 response=button(first)).reply, "refused")

    def test_new_target_banner_replaces_prealert(self):
        first = run()
        rows = ROWS + [sample(3, 80)]
        target = run(rows, 3, previous=first)
        self.assertEqual(target.codes, ("target",))
        self.assertEqual(target.payload["data"]["tag"], first.payload["data"]["tag"])
        self.assertEqual(run(rows, 4, previous=target, response=button(first)).reply, "refused")
        self.assertEqual(run(rows, 4, previous=target, response=button(target)).reply, "simulated")

    def test_after_reboot_cooldown_does_not_drop_critical_or_duplicate_it(self):
        last = None
        for minute, soc, expected in ((0, 9, ("critical",)), (20, 12, ()), (35, 10, ()),
                                      (60, 10, ("critical",)), (90, 10, ())):
            last = run([sample(minute, soc, "unplugged", "not_in_charge")], minute, previous=last)
            self.assertEqual(last.codes, expected)

    def test_bad_input_and_time_rollback_fail_closed(self):
        for slot in (True, 0, "demo", 1000):
            with self.assertRaises(ValueError):
                iphone_tick(ROWS, at=T, slot=slot)
        with self.assertRaises(ValueError):
            Access(enabled="yes")
        with self.assertRaises(ValueError):
            iphone_tick(ROWS, at=T, slot=1, memory={})
        with self.assertRaises(ValueError):
            run(offset=-1, previous=run())

    def test_no_button_without_explicit_plug_home_capability_and_permission(self):
        for rows, context, access in (
            (ROWS, replace(HOME, location="public"), ACCESS),
            (ROWS, replace(HOME, location="unknown"), ACCESS),
            (ROWS, replace(HOME, trip_action_supported=False), ACCESS),
            ([sample(0, 77, None)], HOME, ACCESS),
            (ROWS, HOME, replace(ACCESS, unlocked=False)),
            (ROWS, HOME, replace(ACCESS, can_plan=False)),
        ):
            screen = run(rows, context=context, access=access)
            self.assertIn("prealert", screen.codes)
            self.assertNotIn("actions", screen.payload["data"])
            self.assertIsNone(screen.memory["offer"])

    def test_anomaly_then_loss_of_contact_are_independent_and_not_repeated(self):
        first = run()
        stale = run(offset=10, previous=first)
        self.assertEqual(stale.codes, ("anomaly",))
        self.assertIsNone(stale.memory["offer"])
        offline = run(offset=30, previous=stale)
        self.assertEqual(offline.codes, ("offline",))
        self.assertIsNone(run(offset=90, previous=offline).payload)
        parked = run([sample(0, 77, "unplugged", "not_in_charge")], offset=90)
        self.assertIsNone(parked.payload)
