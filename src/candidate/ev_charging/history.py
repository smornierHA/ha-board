"""Private, append-only EV ledger. All writes for a vehicle import are atomic."""

from contextlib import contextmanager
from dataclasses import asdict
from datetime import UTC, datetime
from decimal import Decimal
import json
import os
from pathlib import Path
import sqlite3

from .adapter import SETTLE, events, instant, readings
from .detection import DEFAULT_POINTS_PER_HOUR, MAX_AGE, MAX_BRIDGE, MAX_CLOCK_LEAD, explicit
from .ledger import Entry, totals, validate_intervals
from .pricing import Quote, Tariff, quote
from .report import Evidence, Origin, statement


SCHEMA = """
CREATE TABLE IF NOT EXISTS ev_events (
    vehicle TEXT NOT NULL, received TEXT NOT NULL, field TEXT NOT NULL, value TEXT,
    PRIMARY KEY (vehicle, received, field)
);
CREATE TABLE IF NOT EXISTS ev_places (
    vehicle TEXT NOT NULL, reference TEXT NOT NULL, location TEXT NOT NULL,
    PRIMARY KEY (vehicle, reference)
);
CREATE TABLE IF NOT EXISTS ev_home_proof (
    vehicle TEXT NOT NULL, reference TEXT NOT NULL,
    PRIMARY KEY (vehicle, reference)
);
CREATE TABLE IF NOT EXISTS ev_deferred (
    vehicle TEXT NOT NULL, reference TEXT NOT NULL, terminal TEXT NOT NULL,
    metered_kwh TEXT, receipt_eur TEXT,
    PRIMARY KEY (vehicle, reference, terminal)
);
CREATE TABLE IF NOT EXISTS ev_revisions (
    vehicle TEXT NOT NULL, reference TEXT NOT NULL, revision INTEGER NOT NULL,
    changed TEXT NOT NULL, operation TEXT NOT NULL, document TEXT NOT NULL,
    PRIMARY KEY (vehicle, reference, revision)
);
CREATE TABLE IF NOT EXISTS ev_confirmed_ends (
    vehicle TEXT NOT NULL, reference TEXT NOT NULL, observed TEXT NOT NULL,
    declared TEXT NOT NULL, level TEXT NOT NULL, confirmed TEXT NOT NULL,
    PRIMARY KEY (vehicle, reference)
);
CREATE TABLE IF NOT EXISTS ev_provisional (
    vehicle TEXT NOT NULL, reference TEXT NOT NULL, observed TEXT NOT NULL,
    document TEXT NOT NULL, PRIMARY KEY (vehicle, reference)
);
"""
EDITABLE = {"start", "end", "start_soc", "end_soc", "location", "metered_kwh",
            "receipt_eur", "partial", "capacity_kwh", "efficiency", "tariffs"}
NUMBERS = {"start_soc", "end_soc", "capacity_kwh", "efficiency", "metered_kwh", "receipt_eur"}
ORIGIN_FIELDS = ("start", "end", "start_soc", "end_soc", "partial", "reason",
                 "location", "metered_kwh", "receipt_eur")


def _encode(value):
    if isinstance(value, Decimal):
        return str(value)
    if isinstance(value, datetime):
        return value.isoformat()
    raise TypeError("Unsupported history value")


def _number(value):
    return Decimal(value) if isinstance(value, str) else value


def _policy(row):
    return tuple(Tariff(instant(t["since"]), _number(t["eur_per_kwh"])) for t in row)


def _entry(vehicle, row):
    q = row["quote"]
    tariff = q["tariff"]
    frozen = Quote(_number(q["grid_kwh"]), _number(q["stored_kwh"]), _number(q["euros"]),
                   q["energy_source"], q["cost_source"], _policy([tariff])[0] if tariff else None)
    return Entry(vehicle, instant(row["start"]), instant(row["end"]),
                 row["location"], row["partial"], frozen)


def _price(row):
    """Reprice a deliberate change using the session's own assumptions."""
    start, end = instant(row["start"]), instant(row["end"])
    if start >= end:
        raise ValueError("Manual sessions need a positive duration")
    for field in NUMBERS:
        row[field] = _number(row.get(field))
    tariffs = _policy(row["tariffs"])
    cost = quote(**{key: row[key] for key in NUMBERS}, location=row["location"],
                 start=start, end=end, tariffs=tariffs)
    if not row["partial"] and cost.grid_kwh is None and cost.euros is None:
        raise ValueError("Mark incomplete manual sessions as partial")
    row.update(start=start, end=end, tariffs=[asdict(t) for t in tariffs],
               duration_seconds=int((end - start).total_seconds()),
               quote=asdict(cost))


def _reference(start):
    return instant(start).isoformat(timespec="microseconds")


def describe_session(report, now):
    """Data freshness and a driver's declaration are independent of HA health."""
    live = report.get("live") or report.get("last_live")
    manual = report.get("manual_end")
    delayed = bool(live and now - instant(live["last"]) >= MAX_BRIDGE)
    if manual and not live:
        status = "unplugged"
    elif report.get("tracking") == "offline":
        status = "unavailable"
    elif live:
        if delayed:
            status = "confirm_end"
        elif report["state"] == "charging" and now - instant(live["last"]) < MAX_AGE:
            status = "charging"
        else:
            status = "waiting"
    elif report.get("tracking") == "parked":
        status = "sleeping"
    elif report.get("last_plug") == "unplugged" and report["state"] == "unplugged":
        status = "unplugged"
    else:
        status = "idle" if report["state"] in ("idle", "waiting") else "unavailable"
    report.update(session_status=status, can_confirm_end=bool(
        delayed and not report.get("live_conflict") and not report.get("deferred")
        and not report.get("retry_source") and live.get("end_soc") is not None))
    return report


def _origin(row):
    """Keep initial observation bounds distinct from later manual entries."""
    if row["operation"] == "import":
        row.setdefault("first_observed", row["start"])
        row.setdefault("start_confirmed", False)
        # 0.4.0 predates this flag. Require confirmation of an ambiguous
        # beginning rather than silently accepting a legacy partial record.
        row.setdefault("start_unconfirmed", row["partial"] and row["reason"] in ("idle", "unplugged"))
    return row


def _verify_completion(row, initial, changes):
    if not initial["partial"] or initial["operation"] not in ("import", "confirm_end"):
        return
    if row["partial"]:
        # A desk edit is not evidence that the origin was complete.
        if initial["start_unconfirmed"]:
            row.update(start_confirmed=False, start_unconfirmed=True)
        return
    if row["end_soc"] is None:
        raise ValueError("Confirm the missing final level before including the session")
    if not initial["start_unconfirmed"]:
        return
    if not row.get("start_confirmed") and not {"start", "start_soc"} <= changes.keys():
        raise ValueError("Explicit start time and level required")
    start, level = row["start"], row["start_soc"]
    first, observed = instant(initial["start"]), _number(initial["start_soc"])
    if start > first or row["end"] < first or level is None:
        raise ValueError("Include the first charging observation and supply the starting level")
    if observed is not None:
        gain = observed - level
        if gain < 0 or (start == first and gain) or row["end_soc"] < observed:
            raise ValueError("Start contradicts the first observation")
        # Same rounding allowance as replay, only for the unobserved span.
        power = _number(initial.get("max_input_kw"))
        limit = (power * Decimal(100) / _number(initial["capacity_kwh"])
                 if power else DEFAULT_POINTS_PER_HOUR)
        seconds = Decimal(str((first - start).total_seconds()))
        if (gain - 1) * 3600 > limit * seconds:
            raise ValueError("Unrealistic gain before the first observation")
    row.update(first_observed=initial["start"], start_confirmed=True, start_unconfirmed=False)


def _private_origin(path):
    """Optional operator declaration per database. Never alter raw measurements."""
    source = Path(path).with_suffix(".origin.json")
    try:
        if source.is_symlink() or not source.is_file() or source.stat().st_size > 4096:
            return ()
        data = json.loads(source.read_text(encoding="utf-8"))
        level = Decimal(str(data["level"]))
        if not level.is_finite() or not 0 <= level <= 100:
            return ()
        return (Origin(instant(data["first"]), instant(data["declared"]), level,
                       instant(data["home_at"]) if data.get("home_at") else None),)
    except (ValueError, KeyError, OSError, TypeError, ArithmeticError, AttributeError, OverflowError):
        return ()


class History:
    """One local connection per importer, serialized writers and immutable revisions."""

    def __init__(self, path):
        if path != ":memory:":
            try:
                fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
            except FileExistsError:
                if os.path.islink(path) or not os.path.isfile(path):
                    raise ValueError("Expected a dedicated regular database file")
            else:
                os.close(fd)
        self.origins = _private_origin(path) if path != ":memory:" else ()
        self.db = sqlite3.connect(path)
        self.db.row_factory = sqlite3.Row
        self.db.executescript(SCHEMA)

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.db.close()

    @contextmanager
    def _transaction(self, vehicle):
        if not isinstance(vehicle, str) or not vehicle.strip():
            raise ValueError("Private vehicle alias required")
        with self.db:
            self.db.execute("BEGIN IMMEDIATE")
            yield

    def _save(self, vehicle, row, operation):
        row["revision"] += 1
        row.update(changed=datetime.now(UTC), operation=operation)
        self.db.execute("INSERT INTO ev_revisions VALUES (?, ?, ?, ?, ?, ?)",
                        (vehicle, row["reference"], row["revision"], row["changed"].isoformat(),
                         operation, json.dumps(row, default=_encode, allow_nan=False)))

    def _latest(self, vehicle):
        rows = self.db.execute(
            """SELECT document FROM ev_revisions AS r
               WHERE vehicle = ? AND operation != 'joined' AND revision = (SELECT MAX(revision) FROM ev_revisions
                 WHERE vehicle = r.vehicle AND reference = r.reference)""", (vehicle,))
        return sorted((_origin(json.loads(row[0])) for row in rows), key=lambda r: instant(r["start"]))

    def audit(self, vehicle, reference):
        rows = self.db.execute(
            """SELECT document FROM ev_revisions WHERE vehicle = ? AND reference = ?
               ORDER BY revision""", (vehicle, reference))
        return [json.loads(row[0]) for row in rows]

    def _check(self, vehicle):
        active = [_entry(vehicle, row) for row in self._latest(vehicle) if not row["excluded"]]
        if len(validate_intervals(active)) != len(active):
            raise ValueError("Duplicate active records")

    def report(self, vehicle, *, as_of, zone, distance_km=None):
        rows = self._latest(vehicle)
        entries = [_entry(vehicle, item) for item in rows if not item["excluded"]]
        summary = {period: totals(entries, vehicle=vehicle, at=as_of, zone=zone, period=period,
                                  distance_km=(distance_km or {}).get(period))
                   for period in ("week", "month", "year")}
        return {"vehicle": vehicle, "history": rows, "totals": summary}

    def add(self, vehicle, **fields):
        """Add a manual session. A matching original start is never reused."""
        if set(fields) - EDITABLE:
            raise ValueError("Unexpected session fields")
        row = dict(location="unknown", partial=False, tariffs=[], excluded=False, reason="manual",
                   revision=0, reference=_reference(fields["start"]))
        row.update(fields)
        _price(row)
        with self._transaction(vehicle):
            if self.audit(vehicle, row["reference"]):
                raise ValueError("Existing session. Use edit instead")
            self._save(vehicle, row, "add")
            self._check(vehicle)
        return row["reference"]

    def revise(self, vehicle, reference, expected_revision, operation, **changes):
        """No destructive edit. A stale UI or another writer must reread the row."""
        if operation not in ("edit", "exclude", "restore") or set(changes) - EDITABLE:
            raise ValueError("Invalid change")
        if (operation == "edit") != bool(changes):
            raise ValueError("Provide changed fields only for edits")
        with self._transaction(vehicle):
            versions = self.audit(vehicle, reference)
            if not versions or type(expected_revision) is not int or len(versions) != expected_revision:
                raise ValueError("Missing or outdated revision")
            if versions[-1]["operation"] == "joined":
                raise ValueError("Archived segment")
            initial = _origin(next((v for v in reversed(versions)
                                    if v["operation"] in ("import", "confirm_end")), versions[0]))
            row = versions[-1].copy()
            row["original"] = {key: initial.get(key) for key in ORIGIN_FIELDS}
            if operation == "edit":
                row.update(changes)
                if "location" in changes and row["location"] != versions[-1]["location"]:
                    row["location_source"] = "manual"
                _price(row)
                _verify_completion(row, initial, changes)
            else:
                row["excluded"] = operation == "exclude"
            _entry(vehicle, row)
            self._save(vehicle, row, operation)
            self._check(vehicle)

    def _capture(self, vehicle, mapping, states, as_of):
        for stamp, field, value in events(mapping, states):
            if stamp > as_of:
                raise ValueError("Observation received after the import cutoff")
            key = vehicle, _reference(stamp), field
            added = self.db.execute("INSERT OR IGNORE INTO ev_events VALUES (?, ?, ?, ?)",
                                    (*key, value))
            if not added.rowcount:
                saved = self.db.execute(
                    "SELECT value FROM ev_events WHERE vehicle = ? AND received = ? AND field = ?",
                    key).fetchone()[0]
                if saved != value:
                    raise ValueError("Conflicting observation for the same field and instant")

    def _readings(self, vehicle, at, *, terminals=None):
        changes = self.db.execute(
            """SELECT received, field, value FROM ev_events
               WHERE vehicle = ? AND received <= ? ORDER BY received, field""",
            (vehicle, _reference(at)))
        events_in_order = ((instant(t), field, value) for t, field, value in changes)
        return list(readings(events_in_order, terminals=terminals))

    def _recover(self, vehicle, supplied, closed, live):
        """A location can be reused while charging, a terminal receipt only at the same end."""
        for item in supplied.values():
            if item.location not in ("unknown", "home", "public"):
                raise ValueError("Invalid location")
            if item.location != "unknown":
                self.db.execute("INSERT OR IGNORE INTO ev_places VALUES (?, ?, ?)",
                                (vehicle, _reference(item.start), item.location))
                if item.location_source == "zone" and item.location == "home":
                    self.db.execute("INSERT OR IGNORE INTO ev_home_proof VALUES (?, ?)",
                                    (vehicle, _reference(item.start)))
        for ref, location, zone in self.db.execute(
                "SELECT reference, location, p.reference IS NOT NULL FROM ev_places "
                "LEFT JOIN ev_home_proof p USING(vehicle,reference) WHERE vehicle = ?", (vehicle,)):
            start = instant(ref)
            if start not in closed and start != live:
                continue
            if start not in supplied:
                supplied[start] = Evidence(start, location, location_source="zone" if zone else "manual")
            elif supplied[start].location != location:
                raise ValueError("Conflicting location. Revise the closed session instead")
        for ref, end, meter, ticket in self.db.execute(
                "SELECT reference, terminal, metered_kwh, receipt_eur FROM ev_deferred "
                "WHERE vehicle = ?", (vehicle,)):
            start = instant(ref)
            if closed.get(start) != instant(end):
                continue
            facts = supplied.get(start, Evidence(start))
            amounts = []
            for old, new in ((_number(meter), facts.metered_kwh), (_number(ticket), facts.receipt_eur)):
                if new is not None and old is not None and new != old:
                    raise ValueError("Conflicting evidence for a deferred session")
                amounts.append(old if new is None else new)
            supplied[start] = Evidence(start, facts.location, *amounts, location_source=facts.location_source)

    def _consolidate(self, vehicle, old, item, terminal):
        """Amend an untouched import only on an explicit, later terminal level."""
        if (terminal is None or not terminal.trailing or old["operation"] != "import"
                or item["reason"] not in ("idle", "unplugged")
                or (item["reason"] != old["reason"] and not (
                    terminal.removed_after_stop and item["reason"] == "unplugged"
                    and old["reason"] in ("idle", "terminal_level_missing")))
                or item["end_soc"] is None):
            return False
        previous = _number(old["end_soc"])
        if previous is not None and (item["end_soc"] <= previous or item["partial"] != old["partial"]):
            return False
        corrected = old | {"end_soc": item["end_soc"], "partial": item["partial"],
                           "reason": item["reason"],
                           "original": {key: old.get(key) for key in ORIGIN_FIELDS}}
        _price(corrected)  # Use original meter, receipt, efficiency and tariff schedule.
        self._save(vehicle, corrected, "consolidate")
        return True

    def _join(self, vehicle, analysis, existing, frames):
        """Archive exact, untouched split imports only. Retain every original revision."""
        for session in [*analysis["history"], analysis["live"]]:
            if not session or not existing:
                continue
            key = _reference(session["start"])
            candidates = [r for r in existing.values()
                          if session["start"] <= instant(r["reference"]) < session["last"]]
            if not any(r["reason"] == "gap" and not r.get("gaps") for r in candidates):
                continue
            # An old engine may have discarded an intermediate, slightly
            # early level. Its fragment then ends before the new gap boundary.
            levels = {f.source: f.soc for f in frames
                      if session["start"] <= f.source <= session["last"]
                      and f.charge == "charge_in_progress" and f.plug == "plugged"
                      and f.soc is not None}
            fragments = candidates
            if any(row.get("gaps") or row["operation"] != "import" or row["excluded"]
                   or row.get("metered_kwh") is not None or row.get("receipt_eur") is not None
                   or row["location"] != "unknown"
                   or instant(row["reference"]) not in levels
                   or levels[instant(row["reference"])] != _number(row["start_soc"])
                   or not ((row["partial"] and row["reason"] == "gap"
                            and instant(row["end"]) < session["last"]
                            and instant(row["end"]) in levels
                            and levels[instant(row["end"])] == _number(row["end_soc"]))
                           or (row["reference"] != key and session["reason"] in ("idle", "unplugged")
                               and instant(row["end"]) == session["last"]
                               and row["reason"] == session["reason"]))
                   for row in fragments):
                continue
            for row in fragments:
                existing.pop(row["reference"])
                self._save(vehicle, dict(row, excluded=True, joined_to=key), "joined")

    def _checkpoint(self, vehicle, result):
        """One provisional snapshot per physical start, outside billable revisions."""
        row = result.get("live") or result.get("last_live")
        if not row or result.get("live_conflict") or result.get("deferred"):
            return
        self.db.execute(
            """INSERT INTO ev_provisional VALUES(?,?,?,?)
               ON CONFLICT(vehicle,reference) DO UPDATE SET
               observed=excluded.observed,document=excluded.document
               WHERE excluded.observed>=ev_provisional.observed
               AND excluded.document<>ev_provisional.document""",
            (vehicle, _reference(row["start"]), _reference(row["last"]),
             json.dumps(row, default=_encode, allow_nan=False)))

    def _after_confirmations(self, vehicle, frames, as_of):
        """Partition replay by observation time. No synthetic unplug in the raw log."""
        manual = None
        for start, last, end, soc, confirmed in self.db.execute(
                "SELECT reference, observed, declared, level, confirmed FROM ev_confirmed_ends "
                "WHERE vehicle=? ORDER BY reference", (vehicle,)):
            first, final, level = instant(start), max(instant(end), instant(last)), Decimal(soc)
            # A retransmission of the last active state is not a new connection.
            # Require newer, coherent evidence of a boundary or a changed level.
            next_source = min((r.source for r in frames
                               if final < r.source <= as_of and r.received <= as_of
                               and -MAX_CLOCK_LEAD <= r.received - r.source < MAX_AGE
                               and (explicit(r) in ("idle", "waiting", "unplugged")
                                    or (r.source > instant(confirmed) and r.plug == "plugged"
                                        and explicit(r) == "charging"
                                        and (r.disconnected or r.soc is not None
                                             and r.soc != level and r.soc != 100)))), default=None)
            frames = [r for r in frames if r.source < first
                      or next_source is not None and r.source >= next_source]
            manual = (None if next_source is not None else
                      dict(end=instant(end), end_soc=level, approximate=True, observed=instant(last)))
        return frames, manual

    def _close_confirmed(self, vehicle, result, values, now, options, facts):
        """Compare and append a declared end in the same transaction as the replay."""
        live = result.get("live") or result.get("last_live")
        if (not result["can_confirm_end"] or not live or set(values) != {"start", "last", "end", "end_soc"}
                or instant(values["start"]) != live["start"] or instant(values["last"]) != live["last"]):
            raise ValueError("Missing or outdated open session")
        start, last = live["start"], live["last"]
        end, level = instant(values["end"]), values["end_soc"]
        elapsed = (end - last).total_seconds()
        power, capacity = options["max_input_kw"], options["capacity_kwh"]
        limit = power * Decimal(100) / capacity if power else DEFAULT_POINTS_PER_HOUR
        if (end > now or end < last.replace(second=0, microsecond=0)
                or type(level) not in (int, Decimal) or not live["end_soc"] <= level <= 100
                or (level-live["end_soc"]-1)*3600 > max(0, Decimal(str(elapsed))) * limit):
            raise ValueError("Inconsistent declared endpoint")
        ref = _reference(start)
        if any(instant(r["end"]) > (live.get("declared_start") or start)
               and instant(r["start"]) < max(last, end) for r in result["history"]):
            raise ValueError("Existing interval overlaps the declared session")
        row = dict(live)
        for key in ("last", "provisional", "to_target", "remaining_min"):
            row.pop(key, None)
        row.update(start=live.get("declared_start") or start, end=max(last, end), end_soc=level,
                   last_observed=last, observed_end_soc=live["end_soc"], end_approximate=True,
                   end_declared=end, reason="unplugged", reference=ref, excluded=False,
                   revision=len(self.audit(vehicle, ref)), max_input_kw=power,
                   start_confirmed=bool(live.get("declared_start")), capacity_kwh=capacity,
                   efficiency=options["efficiency"], tariffs=[asdict(t) for t in options["tariffs"]],
                   metered_kwh=facts.metered_kwh, receipt_eur=None)
        _price(row)
        self.db.execute("INSERT INTO ev_confirmed_ends VALUES(?,?,?,?,?,?)",
                        (vehicle, ref, _reference(last), _reference(end), str(level), _reference(now)))
        self._save(vehicle, row, "confirm_end")
        self._check(vehicle)
        result.update(live=None, last_live=None, state="stale", tracking="parked",
                      manual_end=dict(end=end, end_soc=level, approximate=True, observed=last))

    def import_states(self, *, vehicle, mapping, states, as_of, zone, capacity_kwh,
                      efficiency, target_soc, tariffs=(), evidence=(), max_input_kw=None,
                      distance_km=None, origins=None, confirmation=None):
        """Keep all receipt events for restart. Freeze a closed session once only."""
        as_of = instant(as_of)
        tariffs = tuple(tariffs)
        evidence = tuple(evidence)
        by_start = {instant(item.start): item for item in evidence}
        conflicts = []
        with self._transaction(vehicle):
            self._capture(vehicle, mapping, states, as_of)
            terminals = {}
            frames = self._readings(vehicle, as_of, terminals=terminals)
            raw = frames
            frames, manual = self._after_confirmations(vehicle, frames, as_of)
            # A source timestamp returning alone after an outage is not an
            # observation of a new vehicle state. Keep the last complete frame.
            missing = None
            while (frames and frames[-1].soc is None and explicit(frames[-1]) == "unknown"
                   and not frames[-1].disconnected):
                missing = missing or frames[-1]
                frames = frames[:-1]
            options = dict(vehicle=vehicle, readings=frames,
                           origins=self.origins if origins is None else tuple(origins),
                           capacity_kwh=capacity_kwh, efficiency=efficiency,
                           target_soc=target_soc, tariffs=tariffs,
                           max_input_kw=max_input_kw, zone=zone, as_of=as_of)
            analysis = statement(**options, evidence=evidence)
            existing = {r["reference"]: r for r in self._latest(vehicle)}
            self._join(vehicle, analysis, existing, frames)
            closed = {row["start"]: row["last"] for row in analysis["history"]
                      if _reference(row["start"]) not in existing}
            opened = analysis["live"] or analysis.get("last_live")
            live = opened["start"] if opened else None
            self._recover(vehicle, by_start, closed, live)
            if tuple(by_start.values()) != evidence:
                analysis = statement(**options, evidence=tuple(by_start.values()))
            analysis["manual_end"] = manual
            if manual:
                # Expose the actual old Renault values, separate from the driver statement.
                prior = statement(**(options | {"readings": raw}))
                for key in ("last_source", "last_received", "last_charge", "last_plug", "last_soc"):
                    analysis[key] = prior[key]
                analysis.update(state="stale", tracking="parked", live=None, last_live=None)
            latest = self.db.execute(
                """SELECT value FROM ev_events WHERE vehicle = ? AND received <= ?
                   AND field = 'source' ORDER BY received DESC LIMIT 1""",
                (vehicle, _reference(as_of))).fetchone()
            if missing or (latest and latest[0] is None):
                analysis.update(state="unavailable", tracking="offline",
                                last_live=analysis["live"] or analysis.get("last_live"), live=None)
                if missing and latest and latest[0] is not None and missing.source <= as_of:
                    analysis.update(state="unknown", last_source=missing.source, last_soc=None,
                                    last_charge=None, last_plug=None,
                                    last_received=missing.source_received or missing.received)
            # A terminal status can arrive just before the final SoC of its cycle.
            # Do not freeze a bill at the old percentage in a split import.
            pending = {r.source for r in frames
                       if as_of < (terminals[r.source].deadline if r.source in terminals
                                   else r.received + SETTLE)}
            deferred = []
            # Guard original intervals too, including manually moved or excluded rows.
            originals = {row["reference"]: json.loads(row["document"]) for row in self.db.execute(
                """SELECT reference, document FROM ev_revisions
                   WHERE vehicle = ? AND (revision = 1 OR operation IN ('import', 'consolidate','confirm_end'))
                   ORDER BY revision""", (vehicle,)) if row["reference"] in existing}
            reserved = [_entry(vehicle, row) for row in (*existing.values(), *originals.values())]
            for item in analysis["history"]:
                start, end = item["start"], item.pop("last")
                ref = _reference(start)
                terminal = terminals.get(end)
                if terminal and terminal.removed_after_stop and item["end_soc"] is None:
                    item.update(partial=True, reason="terminal_level_missing")
                if ref in originals:
                    original = originals[ref]
                    if (end != instant(original["end"])
                            or _number(original["start_soc"]) != item["start_soc"]):
                        conflicts.append(ref)
                    elif (item["partial"] != original["partial"]
                          or _number(original["end_soc"]) != item["end_soc"]):
                        if not self._consolidate(vehicle, existing[ref], item, terminals.get(end)):
                            conflicts.append(ref)
                    continue
                facts = by_start.get(start, Evidence(start))
                # A partially delivered packet may still say charging after
                # unplug. Do not commit the preceding cycle as a final row
                # before the frame that caused the interruption settles.
                if end in pending or item["interrupted_by"] in pending:
                    amounts = [str(n) if n is not None else None
                               for n in (facts.metered_kwh, facts.receipt_eur)]
                    if any(n is not None for n in amounts):
                        self.db.execute("INSERT OR REPLACE INTO ev_deferred VALUES (?, ?, ?, ?, ?)",
                                        (vehicle, ref, _reference(end), *amounts))
                    deferred.append(ref)
                    continue
                bill_start = item.get("declared_start") or start
                if any(bill_start < prev.end and prev.start < end for prev in reserved):
                    conflicts.append(ref)
                    continue
                item.update(start=bill_start, end=end, reference=ref,
                            revision=len(self.audit(vehicle, ref)), excluded=False,
                            first_observed=start, start_confirmed=False, max_input_kw=max_input_kw,
                            duration_seconds=int((end - bill_start).total_seconds()),
                            capacity_kwh=capacity_kwh, efficiency=efficiency,
                            tariffs=[asdict(t) for t in tariffs], metered_kwh=facts.metered_kwh,
                            receipt_eur=facts.receipt_eur)
                self._save(vehicle, item, "import")
                self.db.execute("DELETE FROM ev_deferred WHERE vehicle = ? AND reference = ?",
                                (vehicle, ref))
            summary = self.report(vehicle, as_of=as_of, zone=zone, distance_km=distance_km)
            for row in summary["history"]:
                if (row["reason"] == "terminal_level_missing" and row["partial"]
                        and not row["excluded"] and row["reference"] not in conflicts):
                    conflicts.append(row["reference"])
            # A missing terminal level in an earlier, closed interval has
            # no bearing on the current telemetry or its place confirmation.
            # An overlap with this open interval is a different matter.
            current = analysis["live"] or analysis.get("last_live")
            live_conflict = bool(current and any(
                not row["excluded"] and (instant(row["end"]) > (current.get("declared_start") or current["start"])
                or row["reference"] == _reference(current["start"]))
                and instant(row["start"]) <= current["last"]
                for row in summary["history"]))
            result = describe_session(analysis | summary | {"conflicts": conflicts, "deferred": deferred,
                                      "live_conflict": live_conflict}, as_of)
            self._checkpoint(vehicle, result)
            if confirmation is not None:
                self._close_confirmed(vehicle, result, confirmation, as_of, options,
                                      by_start.get(live, Evidence(live)))
                result.update(self.report(vehicle, as_of=as_of, zone=zone, distance_km=distance_km))
                describe_session(result, as_of)
            return result
