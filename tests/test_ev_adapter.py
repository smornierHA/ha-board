"""Simulated HA states, never production fixtures."""

from datetime import datetime, timedelta, UTC
from types import SimpleNamespace
import unittest

from src.candidate.ev_charging.adapter import events, readings, snapshot


T = datetime(2032, 2, 3, 5, tzinfo=UTC)
MAP = {key: f"sensor.example_{key}" for key in ("source", "soc", "plug", "charge", "remaining")}


def event(key, value, seconds):
    return dict(entity_id=MAP[key], state=value, last_updated=T + timedelta(seconds=seconds))


class AdapterTests(unittest.TestCase):
    def test_native_snapshot_accesses_mapped_states_only(self):
        class Cache:
            def get(self, entity):
                data = {"sensor.example_source": T.isoformat(), "sensor.example_soc": "31.5"}
                return SimpleNamespace(state=data[entity], last_updated=T,
                                       attributes={"ignored": "private"})

        mapping = {k: MAP[k] for k in ("source", "soc")}
        raw = snapshot(SimpleNamespace(states=Cache()), mapping)
        self.assertNotIn("attributes", str(raw))
        result, = readings(events(mapping, raw))
        self.assertEqual(result.soc, 31.5)
        self.assertIsNone(result.plug)

    def test_sparse_changes_with_shifted_details_and_missing_values(self):
        rows = [event("soc", "32", 1), event("source", T.isoformat(), 3),
                event("plug", "plugged", 5), event("charge", "charge_in_progress", 10),
                event("remaining", "180", 50), event("soc", "unknown", 320),
                event("source", (T + timedelta(minutes=5)).isoformat(), 325)]
        rows.append({"entity_id": "sensor.example_other", "state": "not for export"})
        a, b = readings(events(MAP, [rows[:2], rows[2:]]))
        self.assertEqual((a.soc, a.plug, a.charge), (32, "plugged", "charge_in_progress"))
        self.assertIsNone(a.remaining)
        self.assertEqual(a.received, T + timedelta(seconds=10))
        self.assertIsNone(b.soc)
        self.assertIsNone(b.remaining_at)
        self.assertEqual((b.plug, b.remaining), ("plugged", 180))

    def test_source_disappearance_invalidates_old_latches(self):
        rows = [event("plug", "plugged", 1), event("source", "unavailable", 20),
                event("source", T.isoformat(), 120)]
        only, = readings(events(MAP, rows))
        self.assertIsNone(only.plug)
        self.assertEqual(only.source, T)

    def test_does_not_replace_missing_renault_date_with_ha_time(self):
        self.assertFalse(list(readings(events(MAP, [event("soc", "60", 1)]))))
        with self.assertRaises(ValueError):
            list(events(MAP, [event("source", "2032-01-02T03:04:05", 1)]))

    def test_mapping_and_numbers_are_validated(self):
        for mapping in (MAP | {"soc": MAP["source"]}, MAP | {"soc": "switch.example_off"}, {}):
            with self.assertRaises(ValueError):
                list(events(mapping, []))
        for value in ("102", "-5", "NaN"):
            with self.assertRaises(ValueError):
                list(events(MAP, [event("soc", value, 0)]))

    def test_only_terminal_soc_may_extend_a_cycle(self):
        for state, expected in (("charge_in_progress", 42), ("charge_ended", 44)):
            rows = [event("soc", "42", 0), event("source", T.isoformat(), 3),
                    event("charge", state, 10), event("remaining", "90", 16),
                    event("soc", "44", 19)]
            row, = readings(events(MAP, rows))
            self.assertEqual(row.soc, expected)
            self.assertIsNone(row.remaining)
            self.assertEqual(row.source, T)

    def test_next_source_at_same_instant_owns_its_soc(self):
        for reverse in (False, True):
            rows = [event("soc", "42", 0), event("source", T.isoformat(), 3),
                    event("charge", "charge_ended", 5)]
            next_rows = [event("soc", "44", 14), event("source", (T+timedelta(seconds=10)).isoformat(), 14)]
            a, b = readings(events(MAP, rows + (next_rows[::-1] if reverse else next_rows)))
            self.assertEqual((a.soc, b.soc), (42, 44))

    def test_terminal_soc_does_not_cross_a_status_change_or_source_loss(self):
        for changed in (event("charge", "charge_in_progress", 13),
                        event("source", "unavailable", 13)):
            rows = [event("soc", "42", 0), event("source", T.isoformat(), 3),
                    event("charge", "charge_ended", 5), changed, event("soc", "44", 14)]
            only, = readings(events(MAP, rows))
            self.assertEqual((only.soc, only.received), (42, T + timedelta(seconds=5)))
