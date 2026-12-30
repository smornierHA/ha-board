"""Entirely synthetic HA registry and state machine. No location leaves detect()."""

from copy import deepcopy
from datetime import datetime, timedelta, UTC
from pathlib import Path
from runpy import run_path
import sys
from types import SimpleNamespace as NS
import unittest
from unittest.mock import patch


detect = run_path(str(Path(__file__).resolve().parents[1] /
                      "src/candidate/ev_collector/home_zone.py"))["detect"]


def entry(entity, key):
    return NS(entity_id=entity, unique_id="fixture_" + key, device_id="one",
              config_entry_id="native", platform="renault", disabled_by=None)


class HomeZoneTests(unittest.TestCase):
    def setUp(self):
        self.now = datetime(2032, 1, 1, 12, 0, tzinfo=UTC)
        self.start = self.now - timedelta(minutes=2)
        self.report = dict(state="charging", last_charge="charge_in_progress", last_plug="plugged",
                           last_source=self.now, live=dict(location="unknown", start=self.start))
        battery = entry("sensor.level", "battery_level")
        self.tracker = entry("device_tracker.vehicle", "car")
        self.clock = entry("sensor.activity", "location_last_activity")
        self.entries = [battery, self.tracker, self.clock]
        self.instance = NS(report=self.report, mapping={"soc": battery.entity_id}, pending=False,
                           data_available=True, health="listening", _now=lambda: self.now)
        registry = NS(async_get=lambda name: battery if name == battery.entity_id else None)
        er = NS(async_get=lambda hass: registry,
                async_entries_for_device=lambda reg, device: self.entries)
        modules = patch.dict(sys.modules, {"homeassistant.helpers": NS(entity_registry=er)})
        modules.start()
        self.addCleanup(modules.stop)
        # A fictitious point on the equator. The offset is about eleven metres.
        self.position = dict(latitude=0.0001, longitude=10, source_type="gps", gps_accuracy=4)
        self.gps = NS(state="home", last_updated=self.start, attributes=self.position)
        self.timestamp = NS(state=self.start.isoformat(), last_updated=self.start, attributes={})
        self.zone = NS(state="0", attributes=dict(latitude=0, longitude=10, radius=90))
        self.states = {self.tracker.entity_id: self.gps, self.clock.entity_id: self.timestamp,
                       "zone.home": self.zone}
        self.hass = NS(states=NS(get=self.states.get))

    def check(self, expected):
        before = deepcopy((self.report, self.entries, self.states))
        self.assertIs(detect(self.hass, self.instance), expected)
        self.assertEqual(before, (self.report, self.entries, self.states))

    def test_strict_inner_zone_includes_uncertainty_radius(self):
        self.check(True)
        self.position["gps_accuracy"] = 15
        self.check(False)
        self.position["gps_accuracy"] = 4
        self.zone.attributes["radius"] = 42
        self.check(False)
        self.zone.attributes["radius"] = 1000
        self.position["longitude"] = 10.001
        self.check(False)

    def test_unknown_accuracy_requires_explicit_exclusive_home_membership(self):
        self.position["gps_accuracy"] = 0
        self.check(False)
        for value in (None, [], "zone.home", ["zone.other"], ["zone.home", "zone.other"]):
            with self.subTest(value=value):
                self.position["in_zones"] = value
                self.check(False)
        self.position["in_zones"] = ["zone.home"]
        self.check(True)
        self.position["latitude"] = 0.0003
        self.check(False)

    def test_ambiguity_foreign_device_disabled_entity_or_wrong_integration(self):
        for item in self.entries:
            for key, value in (("device_id", "two"), ("config_entry_id", "second"),
                               ("platform", "third_party"), ("disabled_by", "user")):
                with self.subTest(key=key, item=item.entity_id), patch.object(item, key, value):
                    self.check(False)
        for item in (self.tracker, self.clock):
            other = deepcopy(item)
            other.entity_id += "_other"
            self.entries.append(other)
            self.check(False)
            other.device_id = "two"
            self.check(True)
            self.entries.pop()
        self.clock.unique_id = "fixture_battery_last_activity"
        self.check(False)

    def test_manufacturer_clock_and_ha_reception_must_both_be_fresh(self):
        for value in ("unknown", "bad", self.start.replace(tzinfo=None).isoformat(),
                      (self.now - timedelta(minutes=10)).isoformat(),
                      (self.start - timedelta(minutes=6)).isoformat(),
                      (self.now + timedelta(seconds=6)).isoformat()):
            with self.subTest(value=value), patch.object(self.timestamp, "state", value):
                self.check(False)
        for state in (self.gps, self.timestamp):
            with patch.object(state, "last_updated", self.now - timedelta(minutes=11)):
                self.check(False)
        self.timestamp.state = (self.start + timedelta(seconds=4)).isoformat()
        self.check(True)
        self.report["live"]["start"] = self.now - timedelta(minutes=10)
        self.check(False)

    def test_ambiguous_stale_or_already_confirmed_location_is_never_reclassified(self):
        for attrs in (dict(location="public"), dict(location="home")):
            with patch.dict(self.report["live"], attrs):
                self.check(False)
        for attrs in (dict(state="stale"), dict(last_plug="unplugged"), dict(live=None),
                      dict(last_charge="charge_ended"), dict(last_source=None)):
            with patch.dict(self.report, attrs):
                self.check(False)
        for key, value in (("pending", True), ("health", "review"), ("data_available", False)):
            with patch.object(self.instance, key, value):
                self.check(False)

    def test_unavailable_restored_invalid_or_conflicting_states_fail_closed(self):
        for key, state in self.states.items():
            with patch.dict(self.states, {key: None}):
                self.check(False)
            with patch.dict(state.attributes, restored=True):
                self.check(False)
            with patch.object(state, "state", "unavailable"):
                self.check(False)
        with patch.object(self.gps, "state", "not_home"):
            self.check(False)
        for key, value in (("latitude", float("nan")), ("longitude", 500),
                           ("gps_accuracy", True), ("gps_accuracy", -1), ("source_type", "router"),
                           ("in_zones", ["zone.other"])):
            with self.subTest(key=key), patch.dict(self.position, {key: value}):
                self.check(False)
        self.position.pop("gps_accuracy")
        self.check(False)
