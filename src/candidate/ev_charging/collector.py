"""Event-driven EV collector. Only plain sensor states cross the executor boundary."""

import asyncio
from collections import deque
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from pathlib import Path
from zoneinfo import ZoneInfo

from .adapter import events, instant
from .detection import MAX_AGE, MAX_BRIDGE, UNKNOWN
from .history import History, describe_session
from .pricing import Tariff
from .report import statement


MAX_RECOVERY = timedelta(days=2)
MAX_BUFFER = 2048
REQUIRED = ("source", "soc", "plug", "charge")
RECOVERY_DELAYS = (timedelta(seconds=30), timedelta(minutes=1))


def projected_state(mapping, entity_id, state):
    """Project the same minimal fields from Recorder and from the event bus."""
    if state.attributes.get("restored"):
        return None
    if (entity_id == mapping.get("remaining")
            and state.attributes.get("unit_of_measurement", "min") != "min"):
        return "unavailable"
    return state.state


def policy(values, zone_name):
    zone = ZoneInfo(zone_name)
    price = values.get("price")
    since = values.get("since")
    if (price is None) != (since is None):
        raise ValueError("Both price and effective date are required")
    tariffs = ()
    if price is not None:
        day = datetime.strptime(since, "%Y-%m-%d").replace(tzinfo=zone)
        tariffs = (Tariff(day, Decimal(str(price))),)
    return {
        "zone": zone,
        "capacity_kwh": Decimal(str(values["capacity_kwh"])),
        "efficiency": Decimal(str(values["efficiency_percent"])) / 100,
        "target_soc": Decimal(str(values["target_soc"])),
        "max_input_kw": Decimal(str(values["max_input_kw"])),
        "tariffs": tariffs,
    }


def _resume_point(path, vehicle):
    path.parent.mkdir(mode=0o700, exist_ok=True)
    if path.parent.is_symlink():
        raise ValueError("Storage directory must be private")
    with History(path) as db:
        db.db.execute("CREATE TABLE IF NOT EXISTS ev_cursor "
                      "(vehicle TEXT PRIMARY KEY, through_utc TEXT NOT NULL)")
        db.db.execute("CREATE TABLE IF NOT EXISTS ev_restored "
                      "(vehicle TEXT, received TEXT, field TEXT, PRIMARY KEY(vehicle, received, field))")
        row = db.db.execute("SELECT through_utc FROM ev_cursor WHERE vehicle=?", (vehicle,)).fetchone()
        return instant(row[0]) if row else None


def _persist(path, vehicle, mapping, records, cutoff, options, markers, hold_cursor):
    with History(path) as db:
        # Recorder may strip the restored flag. Preserve the exact receipt key,
        # never an entity id, to distinguish a placeholder from a real outage.
        reverse = {value: key for key, value in mapping.items()}
        with db.db:
            db.db.executemany("INSERT OR IGNORE INTO ev_restored VALUES (?,?,?)",
                              ((vehicle, stamp.isoformat(), reverse[entity]) for entity, stamp in markers))
            db.db.execute("DELETE FROM ev_restored WHERE vehicle=? AND received < ?",
                          (vehicle, (cutoff - MAX_RECOVERY - timedelta(minutes=2)).isoformat()))
        restored = {(instant(at), field) for at, field in db.db.execute(
            "SELECT received, field FROM ev_restored WHERE vehicle=?", (vehicle,))}
        records = [row for row in records if row["state"] not in ("unknown", "unavailable")
                   or (row["last_updated"], reverse[row["entity_id"]]) not in restored]

        def checked(report):
            # The replay can merge two packets bearing the same source time.
            # An outage between them invalidates all pre-outage sensor values,
            # even if HA kept them unchanged or the collector has restarted.
            until = instant(cutoff).isoformat(timespec="microseconds")
            size, outage = db.db.execute(
                """SELECT COUNT(*), MAX(CASE WHEN field='source' AND value IS NULL THEN received END)
                   FROM ev_events WHERE vehicle=? AND received<=?""", (vehicle, until)).fetchone()
            if outage:
                for field in ("soc", "plug", "charge"):
                    value = db.db.execute(
                        """SELECT value FROM ev_events WHERE vehicle=? AND field=?
                           AND received>? AND received<=? ORDER BY received DESC LIMIT 1""",
                        (vehicle, field, outage, until)).fetchone()
                    if not value or value[0] is None:
                        report["last_" + field] = None
                        report.update(last_live=report.get("live") or report.get("last_live"),
                                      tracking="offline", live=None)
            return report, size

        if hold_cursor:
            # Keep raw observations across restarts but do not freeze any new
            # session until Recorder has had a chance to fill in the gap.
            with db._transaction(vehicle):
                db._capture(vehicle, mapping, records, cutoff)
            report = statement(vehicle=vehicle, as_of=cutoff,
                               readings=db._readings(vehicle, cutoff), **options)
            report.update(db.report(vehicle, as_of=cutoff, zone=options["zone"]))
            report.update(live=None, last_live=None, conflicts=[], deferred=[])
            return checked(report)
        report = db.import_states(vehicle=vehicle, mapping=mapping, states=records,
                                  as_of=cutoff, **options)
        # A crash between the two commits only replays the overlapping window.
        with db.db:
            db.db.execute("INSERT OR REPLACE INTO ev_cursor VALUES (?,?)",
                          (vehicle, cutoff.isoformat()))
        return checked(report)


class Collector:
    """One bounded inbox and one serialized SQLite writer per config entry."""

    def __init__(self, *, db_path, vehicle, mapping, options, execute, recover=None,
                 now=lambda: datetime.now(UTC)):
        self.db_path = Path(db_path)
        self.vehicle = vehicle
        self.mapping = dict(mapping)
        self.options = options
        self._execute = execute
        self._recover = recover
        self._now = now
        self.lock = asyncio.Lock()
        self.report = {}
        self.error = False
        self.fault = None
        self.recovery = "initial"
        self.invalid = self.dropped = 0
        self.stored_events = None
        self._queue = deque(maxlen=MAX_BUFFER)
        self._markers = set()
        self._active = False
        self._restore = True
        self._retry_at = None
        self._retries = 0
        self._missing = set()
        self._changed = None

    def _normalize(self, entity_id, state, updated):
        at = instant(updated)
        row = {"entity_id": entity_id, "state": state, "last_updated": at}
        try:
            next(events(self.mapping, [row]))
        except (ValueError, ArithmeticError, TypeError):
            self.invalid += 1
            row["state"] = "unavailable"
        return row

    def mark_restored(self, entity_id, updated=None):
        """Suppress live projection without poisoning a terminal observation."""
        if updated is not None and entity_id in self.mapping.values():
            self._markers.add((entity_id, instant(updated)))
        if any(self.mapping.get(field) == entity_id for field in REQUIRED):
            self._missing.add(entity_id)
            if self.report:
                if entity_id in (self.mapping["source"], self.mapping["soc"]):
                    self.report = self.report | dict(state="unavailable", tracking="offline",
                                                    last_live=self.report.get("live") or self.report.get("last_live"), live=None)
                if self._changed:
                    self._changed()

    def accept(self, entity_id, state, updated):
        """Called on the event loop, including while a worker is importing."""
        if entity_id not in self.mapping.values():
            return
        row = self._normalize(entity_id, state, updated)
        if any(self.mapping.get(field) == entity_id for field in REQUIRED):
            if row["state"] in UNKNOWN:
                self._missing.add(entity_id)
            else:
                self._missing.discard(entity_id)
        if len(self._queue) == MAX_BUFFER:
            self.dropped += 1
            self._restore = True
        self._queue.append(row)

    @property
    def pending(self):
        return bool(self._queue or self._markers)

    @property
    def active(self):
        return self._active

    @property
    def missing_fields(self):
        # Both the local entity and the replayed packet matter. On source loss
        # replay clears latched values even when HA did not change those entities.
        return [field for field in REQUIRED if self.mapping.get(field) in self._missing
                or self.report.get("last_" + field) in UNKNOWN]

    @property
    def data_available(self):
        source = self.report.get("last_source")
        return (self.active and not self.error and not self.missing_fields
                and self.report.get("state") in ("charging", "idle", "unplugged", "waiting")
                and timedelta() <= self._now() - source < MAX_AGE)

    @property
    def diagnostics(self):
        # Expose only small operational counters, never sensor IDs or observations.
        return {
            "active": self.active, "data_available": self.data_available,
            "missing_fields": self.missing_fields, "stored_events": self.stored_events,
            "recovery": self.recovery, "invalid": self.invalid, "dropped": self.dropped,
            "conflicts": len(self.report.get("conflicts", [])),
            "deferred": len(self.report.get("deferred", [])),
            "sessions": len(self.report.get("history", [])),
            "partial_sessions": sum(bool(item.get("partial")) for item in self.report.get("history", [])),
        }

    @property
    def health(self):
        if not self.active:
            return "stopped"
        if self.error:
            return "error"
        # Closed ledger discrepancies stay visible in diagnostics, not in
        # the availability of the vehicle's latest coherent measurements.
        if self.dropped or self.recovery in ("failed", "limited") or self.report.get("live_conflict"):
            return "review"
        if self.report.get("state") in ("unavailable", "stale", "conflict"):
            return self.report["state"]
        if self.report.get("deferred"):
            return "consolidating"
        return "listening" if self.data_available else "incomplete"

    def subscribe(self, callback):
        self._changed = callback

    async def _restore_rows(self, cutoff):
        start = await self._execute(_resume_point, self.db_path, self.vehicle)
        if start is None:
            self.recovery = "initial"
            return []
        if not self._recover:
            self.recovery = "disabled"
            return []
        lower = cutoff - MAX_RECOVERY
        start -= timedelta(minutes=2)
        self.recovery = "limited" if start < lower else "replayed"
        try:
            rows = await self._recover(max(start, lower), cutoff)
            return [self._normalize(entity, state, stamp) for entity, state, stamp in rows
                    if entity in self.mapping.values() and instant(stamp) <= cutoff]
        except Exception:
            # Recorder is optional. Do not lose the local live stream if it is absent.
            self.recovery = "failed"
            return []

    async def async_start(self):
        self._active = True
        await self.async_refresh()

    async def _flush(self):
        cutoff = self._now()
        batch, self._queue = self._queue, deque(maxlen=MAX_BUFFER)
        # A busy stream (including queue overflow) must not hammer Recorder.
        restore = self._restore if self._retry_at is None else cutoff >= self._retry_at
        self._restore = False
        markers = set()
        try:
            recovered = await self._restore_rows(cutoff) if restore else []
            if restore:
                if self.recovery == "failed" and self._retries < len(RECOVERY_DELAYS):
                    self._retry_at = self._now() + RECOVERY_DELAYS[self._retries]
                    self._retries += 1
                else:
                    # Exhausted retries leave health at "review" but cannot
                    # permanently prevent the local ledger from progressing.
                    self._retry_at = None
                    self._retries = 0
            markers, self._markers = self._markers, set()
            current = recovered + list(batch)
            report, stored = await self._execute(
                _persist, self.db_path, self.vehicle, self.mapping, current, cutoff,
                dict(self.options), markers, self._retry_at is not None)
        except (Exception, asyncio.CancelledError) as exc:
            self._markers.update(markers)
            self.error = True
            self.fault = type(exc).__name__
            self._restore |= restore
            lost = max(0, len(batch) + len(self._queue) - MAX_BUFFER)
            self.dropped += lost
            self._restore |= bool(lost)
            self._queue = deque((*batch, *self._queue), maxlen=MAX_BUFFER)
            if isinstance(exc, asyncio.CancelledError):
                raise
        else:
            self.stored_events = stored
            if (self._missing.intersection((self.mapping["source"], self.mapping["soc"]))
                    or report["last_source"] is None):
                report.update(state="unavailable", tracking="offline", live=None,
                              last_live=report.get("live") or report.get("last_live"))
            self.report, self.error, self.fault = describe_session(report, cutoff), False, None
        if self._changed:
            self._changed()

    async def async_refresh(self):
        async with self.lock:
            if self._active:
                await self._flush()

    async def async_tick(self):
        """Retry failures, settle split packets and age reports while the car sleeps."""
        current = self.report
        now = self._now()
        source = current.get("last_source")
        changed_day = (current and now.astimezone(self.options["zone"]).date()
                       != current["as_of"].astimezone(self.options["zone"]).date())
        expired = (source and now - source >= MAX_AGE
                   and current["state"] not in ("stale", "unavailable"))
        retry = self._retry_at is not None and now >= self._retry_at
        open_row = current.get("live") or current.get("last_live")
        if open_row and current["as_of"] < open_row["last"] + MAX_BRIDGE <= now:
            retry = True
        retry |= bool(current.get("retry_source") and now >= current["retry_source"])
        if retry or self.error or self.pending or current.get("deferred") or expired or changed_day:
            await self.async_refresh()

    async def async_stop(self):
        """Stop after the producer has been detached, waiting for outstanding I/O."""
        async with self.lock:
            if self._active and (self.pending or self.error or self.report.get("deferred")):
                await self._flush()
            self._active = False
            self._changed = None
