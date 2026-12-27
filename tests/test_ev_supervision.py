"""Sensor and iPhone simulations only. No Home Assistant transport."""

import json
import unittest
from dataclasses import replace
from datetime import datetime, timedelta, UTC
from decimal import Decimal as D

from src.candidate.ev_charging.detection import Reading
from src.candidate.ev_charging.supervision import Check, Context, Settings, simulate_trip_action, supervise


T = datetime(2033, 5, 6, 9, tzinfo=UTC)
M = timedelta(minutes=1)
IDLE = "not_in_charge"
RUN = "charge_in_progress"
OFF = "unplugged"
ON = "plugged"
HOME = Context(location="home", location_at=T + 10 * M, home_since=T - 30 * M)
CAR = "demo-one"


def sample(t, soc, charge=RUN, plug=ON, remaining=None, *, delay=0):
    stamp = T + t * M
    return Reading(stamp, stamp + delay * M, soc, plug, charge, remaining)


def tick(rows, minute, *, previous=None, **options):
    memory = None if previous is None else json.loads(json.dumps(previous.memory))
    return supervise(rows, at=T + minute * M, vehicle=CAR, memory=memory, **options)


def codes(decision):
    return [e.code for e in decision.preview.events] if decision.preview else []


class SupervisionTests(unittest.TestCase):
    def test_only_highest_level_no_duplicate_on_restart_or_recovery(self):
        rows = []
        previous = None
        for index, (soc, expected) in enumerate(((30, ["recommended"]), (29, []),
                                                  (15, ["low"]), (10, ["critical"]),
                                                  (10, []), (12, []), (16, []))):
            rows.append(sample(index * 5, soc, IDLE, OFF))
            decision = tick(rows, index * 5, previous=previous)
            self.assertEqual(codes(decision), expected)
            previous = decision
        self.assertEqual(codes(tick([sample(0, 7, IDLE, OFF)], 0)), ["critical"])

    def test_rearm_after_recovery_and_quiet_period(self):
        a = tick([sample(0, 26, IDLE, OFF)], 0)
        b = tick([sample(45, 50, IDLE, OFF)], 45, previous=a)
        c = tick([sample(65, 26, IDLE, OFF)], 65, previous=b)
        self.assertEqual(codes(c), ["recommended"])
        self.assertFalse(codes(tick([sample(50, 26, IDLE, OFF)], 50, previous=b)))

    def test_rearmed_critical_is_postponed_not_lost_during_cooldown(self):
        for retry in (60, 90):
            previous = None
            for minute, soc, expected in ((0, 9, ["critical"]), (20, 12, []), (35, 10, []),
                                          (59, 10, []), (retry, 10, ["critical"]), (180, 9, [])):
                previous = tick([sample(minute, soc, IDLE, OFF)], minute, previous=previous)
                self.assertEqual(codes(previous), expected, minute)

    def test_batch_rearm_requires_an_intermediate_credible_recovery(self):
        first = tick([sample(0, 9, IDLE, OFF)], 0)
        for moment, expected in ((20, ["critical"]), (.25, [])):
            batch = [sample(0, 9, IDLE, OFF), sample(moment, 12, IDLE, OFF),
                     sample(35, 10, IDLE, OFF)]
            deferred = tick(batch, 35, previous=first)
            self.assertFalse(codes(deferred))
            retry = tick(batch + [sample(90, 10, IDLE, OFF)], 90, previous=deferred)
            self.assertEqual(codes(retry), expected)

    def test_postponed_alert_requires_fresh_and_still_low_level(self):
        for code, level in (("recommended", 30), ("low", 15), ("critical", 10)):
            a = tick([sample(0, level, IDLE, OFF)], 0)
            b = tick([sample(20, level+2, IDLE, OFF)], 20, previous=a)
            row = sample(35, level, IDLE, OFF)
            c = tick([row], 35, previous=b)
            self.assertEqual(codes(c), [])
            stale = tick([row], 60, previous=c)
            self.assertNotIn(code, codes(stale))
            cleared = tick([sample(62, level+2, IDLE, OFF)], 62, previous=stale)
            self.assertNotIn(code, codes(cleared))
            self.assertEqual(codes(tick([sample(64, level, IDLE, OFF)], 64, previous=cleared)),
                             [code])

    def test_partial_recharge_rearms_each_band_independently(self):
        for levels, expected in (
            ([9, 25, 9], [["critical"], [], ["critical"]]),
            ([9, 11, 9, 12, 9], [["critical"], [], [], [], ["critical"]]),
            ([15, 16, 15, 17, 15], [["low"], [], [], [], ["low"]]),
            ([9, 14, 17, 14], [["critical"], [], [], ["low"]]),
        ):
            previous = None
            observed = []
            for i, level in enumerate(levels):
                minute = i * 120
                previous = tick([sample(minute, level, IDLE, OFF)], minute, previous=previous)
                observed.append(codes(previous))
            self.assertEqual(observed, expected)

    def test_low_and_cold_grouped_french_preview(self):
        ctx = replace(HOME, celsius=D("-2.5"), temperature_at=T, parked_at=T)
        preview = tick([sample(10, 9, IDLE, OFF)], 10, context=ctx).preview
        self.assertEqual([e.code for e in preview.events], ["critical", "cold", "home_unplugged"])
        payload = preview.payload()
        self.assertEqual(set(payload), {"title", "message", "data"})
        self.assertIn("après roulage", payload["message"])
        self.assertNotIn("actions", payload["data"])
        self.assertIn(CAR, payload["data"]["tag"])

    def test_location_temperature_and_permissions(self):
        row = sample(10, 26, IDLE, OFF)
        for ctx in (Context(), replace(HOME, location="public"),
                    replace(HOME, location_at=T), replace(HOME, home_since=T + 9 * M)):
            ctx = replace(ctx, celsius=-4, temperature_at=T - 20 * M)
            self.assertEqual(codes(tick([row], 10, context=ctx)), ["recommended"])
        for celsius in (0, 2):
            ctx = Context(celsius=celsius, temperature_at=T)
            self.assertNotIn("cold", codes(tick([row], 10, context=ctx)))
        self.assertNotIn("cold", codes(tick([row], 10, settings=Settings(winter=False),
                                              context=Context(celsius=-8, temperature_at=T))))

    def test_no_home_nag_immediately_after_a_deliberate_unplug(self):
        rows = [sample(5, 23), sample(10, 25, IDLE, OFF)]
        self.assertNotIn("home_unplugged", codes(tick(rows, 10, context=HOME)))
        manual = replace(HOME, manual_intervention=True)
        self.assertNotIn("home_unplugged", codes(tick(rows[1:], 10, context=manual)))

    def test_site_rate_limit_can_be_more_restrictive(self):
        rows = [sample(0, 40), sample(5, 43)]
        self.assertEqual(tick(rows, 6).state, "charging")
        small = tick(rows, 6, settings=Settings(max_points_per_hour=D(12)))
        self.assertIn("jump", small.anomalies)
        self.assertIsNone(small.soc)

    def test_vacation_manual_and_custom_targets(self):
        vacation = tick([sample(0, 44, IDLE, OFF)], 0, context=Context(mode="vacation"))
        self.assertEqual(vacation.target, 50)
        self.assertEqual(codes(vacation), ["vacation_low"])
        manual = tick([sample(0, 9, IDLE, OFF)], 0, context=Context(mode="manual"))
        self.assertEqual(codes(manual), ["critical"])
        custom = Settings(prealert=71, daily=74, recommended=32)
        self.assertEqual(codes(tick([sample(0, 31, IDLE, OFF)], 0, settings=custom)), ["recommended"])
        self.assertEqual(codes(tick([sample(0, 72)], 0, settings=custom)), ["prealert"])

    def test_manual_target_is_independent_and_survives_switching_modes(self):
        settings = Settings(manual=95)
        ctx = replace(HOME, mode="manual", trip_action_supported=True)
        rows = [sample(0, 78, IDLE, OFF), sample(5, 80), sample(10, 87)]
        manual = tick(rows, 10, settings=settings, context=ctx)
        self.assertEqual(manual.target, 95)
        self.assertNotIn("target", codes(manual))
        daily = tick(rows, 10, settings=settings, previous=manual)
        self.assertEqual(daily.target, 80)
        self.assertIn("target", codes(daily))
        rows.append(sample(15, 92))
        resumed = tick(rows, 15, settings=settings, context=ctx, previous=daily)
        self.assertEqual(resumed.target, 95)
        self.assertEqual(codes(resumed), ["prealert"])
        self.assertIsNone(resumed.preview.action)
        self.assertEqual(Settings(daily=85).target("manual"), 80)
        for invalid in (False, 0, 101, 82.5):
            with self.assertRaises(ValueError):
                Settings(manual=invalid)

    def test_goal_in_pause_and_after_resuming_is_announced_once(self):
        rows = [sample(0, 76, IDLE, OFF), sample(5, 76), sample(10, 79)]
        pre = tick(rows, 10)
        self.assertEqual(codes(pre), ["prealert"])
        rows.append(sample(15, 80, "waiting_for_current_charge"))
        paused = tick(rows, 15, previous=pre)
        self.assertEqual(paused.state, "waiting")
        self.assertEqual(codes(paused), ["target"])
        self.assertIsNone(paused.estimated_at)
        self.assertFalse(codes(tick(rows, 15, previous=paused)))
        resumed = tick(rows + [sample(20, 80)], 20, previous=paused)
        self.assertFalse(codes(resumed))
        self.assertFalse(codes(tick([rows[-1]], 15)))

    def test_end_and_unplug_batch_uses_confirmed_session_and_its_own_goal(self):
        for mode, target in (("daily", 80), ("long_distance", 100)):
            ctx = Context(mode=mode, selected_at=T)
            rows = [sample(0, target-4, IDLE, OFF), sample(5, target-4),
                    sample(10, target-1), sample(15, target, "charge_ended"),
                    sample(20, target-1, IDLE, OFF)]
            final = tick(rows, 20, context=ctx)
            self.assertEqual((final.state, final.mode), ("unplugged", "daily"))
            self.assertEqual(codes(final), ["target"])
            self.assertIn(f"Niveau reçu {target} %", final.preview.events[0].message)
            self.assertFalse(codes(tick(rows, 20, context=ctx, previous=final)))
            self.assertFalse(codes(tick(rows, 22, context=ctx, previous=final,
                                        settings=Settings(cooldown_min=1))))

    def test_no_target_from_unrelated_or_old_post_charge_levels(self):
        rows = [sample(0, 76, IDLE, OFF), sample(5, 76), sample(10, 79)]
        for suffix, minute, ctx in (
            ([sample(15, 79, "charge_ended"), sample(20, 80, IDLE, OFF)], 20, Context()),
            ([sample(15, 80, "charge_ended"), sample(40, 80, IDLE, OFF)], 40, Context()),
            ([sample(15, 80, "charge_ended"), sample(20, 80, IDLE, OFF)], 20,
             Context(mode="long_distance", selected_at=T)),
            ([sample(15, 100, "charge_ended"), sample(20, 80, IDLE, OFF)], 20, Context())
        ):
            self.assertNotIn("target", codes(tick(rows+suffix, minute, context=ctx)))

    def test_coincident_end_and_unplug_and_next_session_after_a_trip(self):
        ctx = Context(mode="long_distance", selected_at=T)
        rows = [sample(0, 95, IDLE, OFF), sample(5, 96), sample(10, 100, "charge_ended"),
                sample(10, 100, IDLE, OFF)]
        trip = tick(rows, 10, context=ctx)
        self.assertEqual(codes(trip), ["target"])
        self.assertIn("100 %", trip.preview.events[0].message)
        rows.extend([sample(80, 77, IDLE, OFF), sample(85, 78), sample(90, 80, IDLE, OFF)])
        after = tick(rows, 90, context=ctx, previous=trip)
        self.assertEqual(codes(after), ["target"])
        self.assertIn("80 %", after.preview.events[0].message)

    def test_single_start_prealert_and_goal_through_pause_and_restart(self):
        rows = [sample(0, 73, IDLE, OFF)]
        previous = tick(rows, 0)
        for row, expected in ((sample(5, 73), ["started"]),
                              (sample(10, 75), []),
                              (sample(15, 75, "waiting_for_current_charge"), []),
                              (sample(20, 75), []), (sample(25, 77), ["prealert"]),
                              (sample(30, 78), []), (sample(35, 81), ["target"]),
                              (sample(40, 81, IDLE, OFF), [])):
            rows.append(row)
            minute = int((row.source - T) / M)
            result = tick(rows, minute, previous=previous)
            self.assertEqual(codes(result), expected)
            previous = tick(rows + [row], minute, previous=result)
            self.assertEqual(codes(previous), [])

    def test_probable_is_distinct_from_confirmed(self):
        rows = [sample(i * 5, 40 + i, None, None, 160 - 5 * i) for i in range(3)]
        decision = tick(rows, 10)
        self.assertEqual(decision.state, "probable")
        self.assertEqual(codes(decision), ["probable"])
        self.assertIn("probable", decision.preview.payload()["message"])

    def test_estimate_uses_source_clock_and_not_full_charge_countdown(self):
        rows = [sample(i * 5, 65 + i, remaining=410, delay=1) for i in range(3)]
        decision = tick(rows, 11)
        self.assertEqual(decision.estimated_at, T + 75 * M)
        self.assertIsNone(tick(rows[:2], 7).estimated_at)
        self.assertIsNone(tick(rows, 20).estimated_at)
        self.assertIsNone(tick(rows + [sample(15, 67, IDLE, OFF)], 15).estimated_at)
        self.assertIsNone(tick(rows + [sample(15, 67), sample(20, 67)], 20).estimated_at)
        self.assertIsNone(tick(rows + [sample(15, 67, "waiting_for_a_planned_charge"),
                                        sample(20, 67)], 20).estimated_at)

    def test_departure_warning_based_on_eta_or_unplugged(self):
        rows = [sample(i * 5, 70 + i) for i in range(3)]
        ctx = Context(departure=T + 35 * M)
        self.assertIn("departure", codes(tick(rows, 10, context=ctx)))
        self.assertNotIn("departure", codes(tick(rows, 10, context=replace(ctx, departure=T+65*M))))
        self.assertIn("departure", codes(tick([sample(10, 65, IDLE, OFF)], 10, context=ctx)))
        self.assertNotIn("departure", codes(tick([sample(10, 88, IDLE, OFF)], 10, context=ctx)))

    def test_long_distance_expires_at_departure_or_first_use(self):
        ctx = Context(mode="long_distance", selected_at=T, departure=T + 20 * M)
        rows = [sample(0, 60, IDLE, OFF)]
        self.assertEqual(tick(rows, 0, context=ctx).target, 100)
        self.assertEqual(tick(rows, 20, context=ctx).mode, "daily")
        plan = replace(ctx, departure=None)
        used = tick(rows + [sample(5, 60), sample(10, 62, IDLE, OFF)], 10, context=plan)
        self.assertEqual(used.mode, "daily")
        self.assertEqual(tick([], 11, context=plan, previous=used).mode, "daily")
        self.assertEqual(tick([], 12, context=replace(plan, selected_at=T+12*M),
                              previous=used).target, 100)

    def test_simulated_action_restricted_to_confirmed_supported_home_charge(self):
        rows = [sample(0, 74, IDLE, OFF), sample(5, 75), sample(10, 77)]
        ctx = replace(HOME, trip_action_supported=True)
        for invalid in (HOME, replace(ctx, location="public"), replace(ctx, location_at=T),
                        replace(ctx, mode="manual"), replace(ctx, manual_intervention=True)):
            preview = tick(rows, 10, context=invalid).preview
            self.assertNotIn("actions", preview.payload()["data"])
        result = tick(rows, 10, context=ctx)
        action = result.preview.payload()["data"]["actions"][0]["action"]
        trip = simulate_trip_action(result, action, at=T+11*M, vehicle=CAR, context=ctx)
        self.assertEqual(trip.mode, "long_distance")
        for code, minute, who, c in ((action, 15, CAR, ctx), ("bad", 10, CAR, ctx),
                                     (action, 10, "demo-two", ctx), (action, 10, CAR, trip)):
            with self.assertRaises(ValueError):
                simulate_trip_action(result, code, at=T+minute*M, vehicle=who, context=c)

    def test_unexpected_interruption_excludes_unplug_pause_and_manual_stop(self):
        rows = [sample(0, 51, IDLE, OFF), sample(5, 52)]
        stopped = rows + [sample(10, 53, IDLE)]
        self.assertIn("interrupted", codes(tick(stopped, 10)))
        self.assertEqual(codes(tick(stopped, 10, context=Context(manual_intervention=True))), [])
        for row in (sample(10, 53, IDLE, OFF), sample(10, 53, "waiting_for_current_charge")):
            self.assertEqual(codes(tick(rows + [row], 10)), [])

    def test_verification_requires_explicit_later_return_and_keeps_verdict(self):
        ctx = Context(check=Check("start", T))
        first = tick([sample(0, 68)], 0, context=ctx)
        self.assertEqual(first.verification, "pending")
        result = tick([sample(5, 68)], 5, context=ctx, previous=first)
        self.assertEqual(result.verification, "observed")
        later = tick([sample(15, 71, IDLE)], 15, context=ctx, previous=result)
        self.assertEqual(later.verification, "observed")
        failed = tick([sample(10, 71, IDLE)], 10, context=ctx)
        self.assertEqual(failed.verification, "failed")
        self.assertEqual(codes(failed), ["start_failed"])
        rejected = tick([], 0, context=Context(check=Check("stop", T, rejected=True)))
        self.assertEqual(codes(rejected), ["stop_failed"])
        self.assertEqual(tick([sample(5, 62, IDLE, OFF)], 5,
                              context=Context(check=Check("stop", T))).verification, "observed")

    def test_verification_uses_all_valid_observations_in_batch(self):
        for operation, rows in (
            ("start", [sample(5, 60), sample(8, 61, IDLE, OFF)]),
            ("stop", [sample(5, 60, IDLE), sample(8, 61)]),
        ):
            result = tick(rows, 14, context=Context(check=Check(operation, T)))
            self.assertEqual(result.verification, "observed")
            self.assertNotIn(operation + "_failed", codes(result))

    def test_verification_rejects_bad_intermediate_observations(self):
        ctx = Context(check=Check("start", T))
        for candidate in (sample(5, 100), sample(5, 60, RUN, OFF), sample(5, None),
                          sample(5, 60, delay=6), sample(0, 60)):
            rows = [sample(-2, 60, IDLE, OFF), candidate, sample(12, 60, IDLE)]
            self.assertEqual(tick(rows, 14, context=ctx).verification, "failed")

    def test_late_false_full_future_conflict_and_recovery(self):
        for row in (sample(5, 100), sample(5, 100, IDLE, OFF, delay=12),
                    sample(5, 50, RUN, OFF), sample(5, 100, delay=-3)):
            start = sample(0, 48)
            result = tick([start, row], int((row.received-T)/M))
            self.assertIn("anomaly", codes(result))
            self.assertNotIn("target", codes(result))
            self.assertIsNone(result.estimated_at)
        full = tick([sample(0, 100, IDLE, OFF)], 0)
        self.assertIn("unconfirmed_full", full.anomalies)
        recovered = tick([sample(0, 48), sample(5, 100), sample(10, 49)], 10)
        self.assertFalse(recovered.anomalies)

    def test_offline_after_grace_and_no_spam_across_restart(self):
        rows = [sample(0, 36)]
        stale = tick(rows, 10)
        self.assertEqual(codes(stale), ["anomaly"])
        self.assertIsNone(stale.soc)
        loss = tick(rows, 30, previous=stale)
        self.assertEqual(codes(loss), ["offline"])
        self.assertFalse(codes(tick(rows, 90, previous=loss)))
        empty = tick([], 0)
        self.assertIn("offline", codes(tick([], 31, previous=empty)))

    def test_sleeping_unplugged_car_is_not_an_outage(self):
        rows = [sample(0, 48, IDLE, OFF)]
        sleep = tick(rows, 45)
        self.assertIn("stale", sleep.anomalies)
        self.assertFalse(codes(sleep))
        self.assertEqual(codes(tick(rows, 45, context=Context(last_contact=T))), ["offline"])
        ctx = Context(last_contact=T+44*M, departure=T+65*M)
        self.assertEqual(codes(tick(rows, 45, context=ctx)), ["departure"])
        with self.assertRaises(ValueError):
            tick(rows, 44, context=Context(last_contact=T+45*M))

    def test_full_then_unplugged_and_delayed_physical_check(self):
        ctx = Context(mode="long_distance", selected_at=T)
        rows = [sample(0, 95, IDLE, OFF), sample(5, 96), sample(10, 98)]
        full = tick(rows + [sample(15, 100, IDLE, OFF)], 15, context=ctx)
        self.assertEqual(full.mode, "daily")
        self.assertIn("target", codes(full))
        self.assertIn("100 %", full.preview.payload()["message"])
        ended = rows + [sample(15, 100, "charge_ended")]
        self.assertEqual(tick(ended, 15, context=ctx).mode, "long_distance")
        gone = tick(ended + [sample(20, 100, IDLE, OFF)], 20, context=ctx)
        self.assertEqual(gone.mode, "daily")
        late = tick([sample(20, 42)], 20, context=Context(check=Check("start", T)))
        self.assertEqual(late.verification, "failed")

    def test_notifications_disabled_and_inputs(self):
        for settings in (Settings(notifications_enabled=False),
                         Settings(muted=frozenset({"critical"}))):
            result = tick([sample(0, 9, IDLE, OFF)], 0, settings=settings)
            self.assertIsNone(result.preview)
        for kwargs in ({"critical": 15}, {"low": True}, {"daily": 77},
                       {"prealert": 110}, {"offline_min": 3}):
            with self.assertRaises(ValueError):
                Settings(**kwargs)
        with self.assertRaises(ValueError):
            tick([], 0, context=Context(mode="long_distance"))
        with self.assertRaises(ValueError):
            Context(location="home", location_at=T.replace(tzinfo=None))
        with self.assertRaises(ValueError):
            supervise([], at=T, vehicle="second", memory=tick([], 0).memory)
        with self.assertRaises(ValueError):
            tick([], 0, previous=tick([], 10))


class ChargeScopeTests(unittest.TestCase):
    def test_close_sessions_under_an_hour_have_independent_alerts(self):
        rows, previous = [], None
        for t, soc, expected in ((0, 76, []), (5, 76, ["started"]), (10, 77, ["prealert"]),
                                 (15, 80, ["target"]), (20, 80, []), (25, 76, []),
                                 (30, 76, ["started"]), (35, 77, ["prealert"]),
                                 (40, 80, ["target"])):
            parked = t in (0, 20, 25)
            rows.append(sample(t, soc, IDLE if parked else RUN, OFF if parked else ON))
            previous = tick(rows, t, previous=previous)
            self.assertEqual(codes(previous), expected, t)
            previous = tick(rows, t, previous=previous)
            self.assertEqual(codes(previous), [])

    def test_exceptional_goal_and_roundtrip_under_an_hour(self):
        rows = [sample(0, 76, IDLE, OFF), sample(5, 77)]
        daily = tick(rows, 5)
        self.assertEqual(codes(daily), ["prealert"])
        rows.append(sample(10, 80))
        goal = tick(rows, 10, previous=daily)
        self.assertEqual(codes(goal), ["target"])
        trip = Context(mode="long_distance", selected_at=T + 11*M)
        rows.extend(sample(t, soc) for t, soc in ((15, 85), (20, 90), (25, 95), (30, 97)))
        ahead = tick(rows, 30, previous=goal, context=trip)
        self.assertEqual(codes(ahead), ["prealert"])
        back = tick(rows, 31, previous=ahead)
        self.assertFalse(codes(back))
        again = tick(rows, 32, previous=back, context=trip)
        self.assertFalse(codes(again))
        rows.append(sample(35, 100))
        reached = tick(rows, 35, previous=again, context=trip)
        self.assertEqual(codes(reached), ["target"])
        self.assertFalse(codes(tick(rows, 36, previous=reached)))
