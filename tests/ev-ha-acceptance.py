"""Opt-in HA Core lifecycle test. See docs/EV-HA-ACCEPTANCE.md for prerequisites."""

import asyncio
from datetime import UTC, datetime, timedelta
import hashlib
import json
import os
from pathlib import Path
import shutil
import socket
import sqlite3
import subprocess
import sys
import tempfile
from types import MappingProxyType
import zipfile


KEYS = ("battery_level", "battery_last_activity", "charge_state", "plug_state",
        "charging_remaining_time")
SOC, SOURCE, STATUS, PLUG, REMAINING = KEYS
DOMAIN = "ev_collector"
CONFIG = {"capacity_kwh": 40, "efficiency_percent": 80, "max_input_kw": 22,
          "target_soc": 80, "price": .30, "since": "2025-01-01"}
PASSIVE_SHA = "6da96c12e8f588307394c039604c74c0ace78b4817058a41f2c6fe0772763fb1"
UPGRADE = ("seed", "maison", "resume", "retreat")


def name(key):
    return "sensor.demo_" + key


def offline(event, args):
    if (event in ("socket.connect", "socket.bind", "socket.sendto")
            and args[0].family in (socket.AF_INET, socket.AF_INET6)):
        raise RuntimeError("IP connections and listeners are forbidden in this test")


def acceptance(previous=None, *, delivery=False):
    """Run each HA boot in a new interpreter. Never accept a real config directory."""
    if not __debug__:
        raise RuntimeError("Assertions must be enabled")
    root = Path(__file__).resolve().parents[1]
    with tempfile.TemporaryDirectory(prefix="ev-local-") as directory:
        work = Path(directory)
        env = {"HOME": directory, "TMPDIR": directory, "PATH": os.environ["PATH"],
               "PYTHONDONTWRITEBYTECODE": "1"}
        package = work / "passive.zip"
        build = [sys.executable, root / "scripts/build_ev_collector.py"]
        if previous is not None:
            data = previous.read_bytes()
            if hashlib.sha256(data).hexdigest() != PASSIVE_SHA:
                raise ValueError("Expected the verified 0.4.0 passive package")
            package.write_bytes(data)
            print("passive", PASSIVE_SHA, flush=True)
            combined = work / "maison.zip"
            args = ["--delivery"] if delivery else []
            subprocess.run([*build, combined, "--maison", *args], cwd=work, env=env, check=True)
            runs = (("upgrade", UPGRADE),)
        else:
            subprocess.run([*build, package], cwd=work, env=env, check=True)
            runs = (("reboot", ("start", "finish", "verify")), ("gap", ("gap",)))
        for group, phases in runs:
            folder = work / group
            fixture = folder / "custom_components/ev_fixture"
            fixture.mkdir(parents=True)
            (fixture / "manifest.json").write_text(
                '{"domain":"ev_fixture","name":"Synthetic device","version":"1.0.0",'
                '"requirements":[],"config_flow":true,"codeowners":[]}')
            (fixture / "__init__.py").write_text("async def async_setup_entry(hass, entry): return True\n")
            (fixture / "config_flow.py").write_text(
                "from homeassistant import config_entries\n"
                "class ConfigFlow(config_entries.ConfigFlow, domain='ev_fixture'):\n    VERSION=1\n")
            for phase in phases:
                # Only change the code between boots. Never replace the database
                # or restore an older HA registry to simulate a successful rollback.
                component = fixture.parent / DOMAIN
                if phase in ("maison", "retreat"):
                    shutil.rmtree(component)
                if not component.exists():
                    with zipfile.ZipFile(combined if phase == "maison" else package) as archive:
                        archive.extractall(folder)
                if phase in UPGRADE:
                    version = json.loads((component / "manifest.json").read_text())["version"]
                    assert version == ("0.6.0" if phase in ("maison", "resume") else "0.4.0")
                    assert not (component / "mobile.py").exists()
                subprocess.run([sys.executable, "-u", Path(__file__).resolve(), phase],
                               cwd=folder, env=env, check=True, timeout=60)


async def install(hass):
    from homeassistant import config_entries as ce
    from homeassistant.helpers import device_registry as dr, entity_registry as er

    # Synthetic registry entries only. Never set up the Renault integration.
    fixture = ce.ConfigEntry(version=1, minor_version=1, domain="ev_fixture",
        title="Synthetic car", source="user", unique_id="demo", data={}, options={},
        discovery_keys=MappingProxyType({}), subentries_data=[])
    await hass.config_entries.async_add(fixture)
    assert fixture.state == ce.ConfigEntryState.LOADED
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=fixture.entry_id, identifiers={("ev_fixture", "car")}, name="Test")
    for key in KEYS:
        entity = er.async_get(hass).async_get_or_create(
            "sensor", "renault", "demo_" + key, config_entry=fixture,
            device_id=device.id, suggested_object_id="demo_" + key)
        assert entity.entity_id == name(key)
    result = await configure(hass)
    assert result["type"] == "create_entry"


async def configure(hass):
    flow = hass.config_entries.flow
    form = await flow.async_init(DOMAIN, context={"source": "user"})
    assert form["type"] == "form"
    return await flow.async_configure(form["flow_id"], dict(CONFIG, battery=name(SOC)))


def check_session(collector):
    assert not collector.error and not collector.report["conflicts"]
    row, = collector.report["history"]
    assert row["start_soc"] == "40" and row["end_soc"] == "44" and not row["partial"]
    assert row["quote"]["grid_kwh"] == "2" and row["quote"]["euros"] is None
    assert row["location"] == "unknown"
    return row


def verify_backup(path):
    if os.name == "posix":
        assert path.stat().st_mode & 0o777 == 0o600
        assert path.parent.stat().st_mode & 0o777 == 0o700
    db = sqlite3.connect(path)
    backup = sqlite3.connect(path.parent / "copy.db")
    restoration = sqlite3.connect(path.parent / "check.db")
    try:
        # Recorder may have removed the restored marker from HA placeholders.
        # This scenario never sent a real unavailable state.
        assert db.execute("SELECT COUNT(*) FROM ev_events WHERE value IS NULL").fetchone() == (0,)
        db.backup(backup)
        backup.backup(restoration)
        for conn in (db, backup, restoration):
            assert conn.execute("PRAGMA integrity_check").fetchone() == ("ok",)
            assert conn.execute("SELECT COUNT(*) FROM ev_revisions").fetchone() == (1,)
    finally:
        db.close()
        backup.close()
        restoration.close()


async def rollback(hass, entry):
    entries = hass.config_entries
    assert await entries.async_unload(entry.entry_id)
    assert not hass.data[DOMAIN]
    assert await entries.async_setup(entry.entry_id)
    form = await entries.options.async_init(entry.entry_id)
    result = await entries.options.async_configure(
        form["flow_id"], dict(CONFIG, efficiency_percent=70, target_soc=85, price=.69))
    assert result["type"] == "create_entry"
    await hass.async_block_till_done()
    current = entry.runtime_data
    assert current.options["target_soc"] == 85
    assert check_session(current)["efficiency"] == "0.8"
    duplicate = await configure(hass)
    assert duplicate["type"] == "abort" and duplicate["reason"] == "already_configured"
    await hass.async_add_executor_job(verify_backup, current.db_path)
    assert (await entries.async_remove(entry.entry_id))["require_restart"] is False
    await hass.async_block_till_done()
    assert not entries.async_entries(DOMAIN) and current.db_path.exists()


def check_ledger(path, original, expected):
    """Compare persisted documents, not the enriched in-memory projections."""
    db = sqlite3.connect(Path(path).as_uri() + "?mode=ro", uri=True)
    try:
        assert db.execute("PRAGMA integrity_check").fetchone() == ("ok",)
        rows = db.execute("SELECT document FROM ev_revisions ORDER BY reference").fetchall()
        assert len(rows) == expected and json.loads(rows[0][0]) == original
    finally:
        db.close()


async def upgrade(hass, entry, phase, packet):
    """Keep the original entry, its private ledger and every new observation."""
    collector = entry.runtime_data
    identity = Path("synthetic.ledger")
    if phase == "seed":
        packet(0, 40, "not_in_charge", "unplugged")
        packet(5, 40, "charge_in_progress")
        packet(10, 42, "charge_in_progress")
        packet(15, 44, "charge_ended", "unplugged")
        await hass.async_block_till_done()
        identity.write_text(json.dumps([entry.entry_id, str(collector.db_path), check_session(collector)]))
        await hass.async_add_executor_job(verify_backup, collector.db_path)
        return
    entry_id, path, original = json.loads(identity.read_text())
    assert entry.entry_id == entry_id and str(collector.db_path) == path
    assert collector.active and collector.recovery == "replayed"
    await hass.async_add_executor_job(check_ledger, path, original, 1 if phase == "maison" else 2)
    if phase != "retreat":
        from custom_components.ev_collector import maison
        assert DOMAIN + "/view" in hass.data["websocket_api"]
        assert not collector.maison_fault
        if maison.DELIVERY:
            assert hass.services.has_service(DOMAIN, "configure_delivery")
            assert not collector.push_enabled and not collector.push_bindings
        # A registered fake mobile target enables normal validation. A call
        # would be a test failure even when HA suppresses the exception.
        attempted = []

        async def trap(call):
            attempted.append(call.service)

        mobile = "mobile_app_fixture"
        hass.services.async_register("notify", mobile, trap)
        if phase == "maison":
            assert collector.maison_analysis["samples"] == 3
            assert collector.maison_analysis["grid_kwh"] == 2
            assert not collector.maison_preferences["notifications"]["enabled"]
            options = dict(collector.maison_preferences)
            options["notifications"] = dict(options["notifications"], enabled=True,
                recipients=[mobile], types=["prealert", "target"])
            await maison.async_request(hass, dict(type=DOMAIN + "/preferences",
                entry_id=entry_id, revision=collector.maison_revision, preferences=options))
            packet(0, 74, "not_in_charge", "unplugged")
            packet(3, 74, "charge_in_progress")
            packet(6, 76, "charge_in_progress")
            packet(9, 77, "charge_in_progress")
            await hass.async_block_till_done()
            assert not collector.maison_fault and collector.maison_analysis["live"]
            assert collector.maison_forecast["target"] == 80
            notice, = collector.maison_alerts["queue"]
            assert notice["codes"] == ["prealert"] and notice["recipient"] == mobile
            await maison.async_request(hass, dict(type=DOMAIN + "/place", entry_id=entry_id,
                start=collector.report["live"]["start"].isoformat(), location="home"))
            packet(12, 80, "charge_ended", "unplugged")
            await hass.async_block_till_done()
        assert collector.maison_preferences["notifications"]["recipients"] == [mobile]
        # Explicit extra evaluation of the same ledger, including after boot.
        await maison.async_cycle(hass, collector)
        await hass.async_block_till_done()
        assert not collector.maison_fault and not attempted
        assert [n["codes"] for n in collector.maison_alerts["queue"]] == [["target"], ["prealert"]]
        analysis = collector.maison_analysis
        assert not analysis["live"] and analysis["samples"] == 4 and analysis["median_min"] == 3
        assert analysis["grid_kwh"] == 3 and analysis["euros"] == .9
    else:
        assert not hasattr(collector, "maison_alerts") and "websocket_api" not in hass.config.components
        packet(0, 80, "not_in_charge", "unplugged")
        await hass.async_block_till_done()
        assert collector.health == "listening"
    first, second = collector.report["history"]
    assert not collector.error and not collector.report["conflicts"]
    assert all(first[key] == value for key, value in original.items())
    assert float(second["quote"]["euros"]) == .9
    assert (second["start_soc"], second["end_soc"]) == ("74", "80")
    assert not second["partial"] and second["location"] == "home"
    await hass.async_add_executor_job(check_ledger, path, original, 2)


async def scenario(hass, entry, phase):
    from homeassistant.components.recorder import get_instance

    def send(stamp, data, *, retransmit=False):
        for key, value in data.items():
            attrs = {"unit_of_measurement": "min"} if key == REMAINING else {}
            hass.states.async_set(name(key), str(value), attributes=attrs, force_update=retransmit,
                                  timestamp=stamp.timestamp())

    def packet(minutes, level, status, plug="plugged"):
        stamp = start + timedelta(minutes=minutes)
        data = {SOURCE: stamp.isoformat(), STATUS: status, PLUG: plug, REMAINING: 160 - minutes}
        if level is not None:
            data[SOC] = level
        send(stamp, data)

    clock = Path("synthetic.time")
    collector = entry.runtime_data
    assert not collector.error
    if phase in UPGRADE:
        offset = {"seed": 120, "maison": 13, "resume": 0, "retreat": 0}[phase]
        start = datetime.now(UTC).replace(microsecond=0) - timedelta(minutes=offset)
        await upgrade(hass, entry, phase, packet)
        return
    if phase in ("start", "gap"):
        offset = 55 if phase == "gap" else 1
        start = datetime.now(UTC).replace(microsecond=0) - timedelta(minutes=15, seconds=offset)
        clock.write_text(start.isoformat())
        packet(0, 40, "not_in_charge", "unplugged")
        packet(5, 40, "charge_in_progress")
        packet(10, 42, "charge_in_progress")
        await hass.async_block_till_done()
        assert collector.report["state"] == "charging"
        if phase == "gap":
            assert await hass.config_entries.async_unload(entry.entry_id)
        packet(15, None, "charge_ended")
        await hass.async_block_till_done()
        if phase == "start":
            assert len(collector.report["deferred"]) == 1 and not collector.report["history"]
            return
    else:
        start = datetime.fromisoformat(clock.read_text())
        assert collector.recovery == "replayed"
        assert collector.health == "unavailable"  # restored substitutes are not real samples
        if phase == "verify":
            check_session(collector)
            await rollback(hass, entry)
            return
    terminal = start + timedelta(minutes=15)
    final = terminal + timedelta(seconds=9)
    await asyncio.sleep(max(0, (final - datetime.now(UTC)).total_seconds()) + .1)
    send(final, {SOC: 44})
    if phase == "gap":
        # The state machine now only has the later unplug time. Recorder must
        # reconstruct the preceding stop and its exact original timestamp.
        removal = terminal + timedelta(seconds=29)
        send(removal, {SOURCE: removal.isoformat(), STATUS: "not_in_charge", PLUG: "unplugged"})
        await hass.async_block_till_done()
        await get_instance(hass).async_block_till_done()
        assert await hass.config_entries.async_setup(entry.entry_id)
        collector = entry.runtime_data
        assert collector.recovery == "replayed"
        assert collector.report["state"] == "unplugged"
        assert check_session(collector)["end"] == terminal.isoformat()
        send(datetime.now(UTC), {SOURCE: "unavailable"})
        await hass.async_block_till_done()
        assert collector.health == "unavailable"
        stamp = datetime.now(UTC)
        send(stamp, {SOURCE: stamp.isoformat()})
        await hass.async_block_till_done()
        assert collector.active and collector.health == "incomplete"
        assert not collector.data_available
        assert {"plug", "soc", "charge"} <= set(collector.missing_fields)
        # Re-emit synthetic fields even if HA has an unchanged value in its cache.
        stamp = datetime.now(UTC)
        send(stamp, {SOURCE: stamp.isoformat(), SOC: 45, STATUS: "not_in_charge",
                     PLUG: "unplugged"}, retransmit=True)
    else:
        await hass.async_block_till_done()
        check_session(collector)
        send(datetime.now(UTC), {SOURCE: terminal.isoformat(), STATUS: "charge_ended",
                                PLUG: "plugged", REMAINING: 145})
    await hass.async_block_till_done()
    assert collector.health == "listening"
    check_session(collector)


async def boot(phase):
    from homeassistant import bootstrap, config_entries as ce, core, loader
    from homeassistant.components.recorder import get_instance
    from homeassistant.const import __version__

    if not Path("custom_components/ev_fixture").is_dir() or Path.cwd().parent != Path.home():
        raise RuntimeError("Missing isolated fixture")
    combined = phase in ("maison", "resume")
    if combined:
        from unittest.mock import AsyncMock
        from homeassistant.components import http
        # websocket_api depends on http. Keep HA's native schema/registration
        # and stub just address selection and the listening socket in this child.
        http.async_get_source_ip = AsyncMock(return_value="127.0.0.1")
        http.HomeAssistantHTTP.start = AsyncMock()
        if hasattr(http.HomeAssistantHTTP, "async_bind"):
            http.HomeAssistantHTTP.async_bind = AsyncMock()
    hass = core.HomeAssistant(str(Path.cwd()))
    hass.config.skip_pip = True
    loader.async_setup(hass)
    # This interpreter lives for one test boot only. No UI, HTTP, analytics or discovery.
    bootstrap.DEFAULT_INTEGRATIONS = set()
    config = {"homeassistant": {"time_zone": "Europe/Paris", "name": "Test",
              "latitude": 0, "longitude": 0, "elevation": 0, "country": "FR",
              "unit_system": "metric"}, "sensor": {}, "recorder": {"commit_interval": 1}}
    try:
        assert await bootstrap.async_from_config_dict(config, hass) is hass
        await hass.async_start()
        await hass.async_block_till_done()
        assert "recorder" in hass.config.components
        if combined:
            assert "websocket_api" in hass.config.components
            assert getattr(hass.http, "site", None) is None and hass.http.runner is None
            assert getattr(hass.http, "_server", None) is None
        else:
            assert "http" not in hass.config.components
        if phase in ("start", "gap", "seed"):
            await install(hass)
            await hass.async_block_till_done()
        assert "renault" not in hass.config.components
        entry, = hass.config_entries.async_entries(DOMAIN)
        assert entry.state == ce.ConfigEntryState.LOADED
        await scenario(hass, entry, phase)
        await get_instance(hass).async_block_till_done()
        print(__version__, phase, "passed")
    finally:
        await hass.async_stop(force=True)


if __name__ == "__main__":
    sys.addaudithook(offline)
    if len(sys.argv) == 1:
        acceptance()
    elif len(sys.argv) == 3 and sys.argv[1] in ("--maison", "--delivery"):
        acceptance(Path(sys.argv[2]), delivery=sys.argv[1] == "--delivery")
    elif len(sys.argv) == 2 and sys.argv[1] in (*UPGRADE, "start", "finish", "verify", "gap"):
        asyncio.run(boot(sys.argv[1]))
    else:
        raise SystemExit("usage: ev-ha-acceptance.py [--maison|--delivery VERIFIED_PASSIVE_ZIP]")
