"""Opt-in iOS proposals. Only local SQLite, no service call or network."""

from decimal import Decimal
import json
import re
import secrets
from zoneinfo import ZoneInfo

from .adapter import instant
from .detection import MAX_AGE
from .history import History
from .notifications import Outbox
from .supervision import Context, MIN, Settings, _battery_alerts, _goal, _recent

TYPES = ("recommended", "low", "critical", "started", "interrupted", "prealert", "target",
         "override", "finished", "unplugged", "cold", "offline")
CLOCK = r"(?:[01][0-9]|2[0-3]):[0-5][0-9]"
MAX_QUEUE = 20


def default_alerts():
    return {"enabled": False, "recipients": [], "from": "00:00", "until": "00:00",
            "types": list(TYPES), "private": True, "temperature": ""}


def validate_alerts(value):
    """Syntactic whitelist. The UI adapter must also authorize the local sensor and mobile targets."""
    if type(value) is not dict or set(value) != set(default_alerts()):
        raise ValueError("Invalid notification profile")
    if any(type(value[f]) is not bool for f in ("enabled", "private")):
        raise ValueError("Expected explicit switches")
    for field in ("from", "until"):
        if type(value[field]) is not str or not re.fullmatch(CLOCK, value[field]):
            raise ValueError("Invalid local time")
    for field, limit in (("recipients", 12), ("types", len(TYPES))):
        items = value[field]
        if (type(items) is not list or len(items) > limit or any(type(s) is not str for s in items)
                or len(set(items)) != len(items)):
            raise ValueError("Expected distinct choices")
    if any(not re.fullmatch(r"mobile_app_[a-z0-9_]{1,128}", r) for r in value["recipients"]):
        raise ValueError("Invalid local mobile target")
    if set(value["types"]) - set(TYPES):
        raise ValueError("Unknown alert type")
    temp = value["temperature"]
    if type(temp) is not str or (temp and not re.fullmatch(r"sensor\.[a-z0-9_]{1,200}", temp)):
        raise ValueError("Invalid temperature sensor")
    return value


def _open(config, now, zone):
    start, end = config["from"], config["until"]
    local = now.astimezone(zone).strftime("%H:%M")
    allowed = start <= local < end if start < end else local >= start or local < end
    return bool(config["enabled"] and config["recipients"] and allowed)


def _settings(p):
    return Settings(recommended=p.get("recommend", 30), low=p.get("low", 15),
                    critical=p.get("critical", 10), prealert=p.get("pre", 77),
                    daily=p.get("daily", 80), long_distance=p.get("long_distance", 100),
                    vacation=p.get("vacation", 50), vacation_low=p.get("vacLow", 45),
                    manual=p.get("manual", 80), winter=p.get("winter", True))


def _identity(row):
    """Keep the original start key even when the displayed start is corrected."""
    return instant(row.get("first_observed") or row["start"]).isoformat()


def _fragments(row):
    return {instant(t).isoformat() for t in row.get("resumed_at", ())}


def _reconcile(state, out, row):
    """Keep the physical scope when a later replay shows only a known fragment."""
    token = _identity(row)
    aliases = _fragments(row)
    known = set(state.get("fragments", ()))
    if token in known or known.intersection(aliases):
        aliases.update(known)
        aliases.add(token)
        token = min(aliases, key=instant)
    aliases.discard(token)
    state["fragments"] = [token, *sorted(aliases, key=instant)[-255:]]
    out.join_session(token, aliases)
    for field in ("session", "closed", "override_start", "awaiting_end"):
        if state.get(field) in aliases:
            state[field] = token
    return token


def _terminal(report, now, state, confirmed):
    """Only import evidence, never a later manual edit, can announce a physical end."""
    session = state.get("session")
    for row in reversed(report.get("history", ())):
        if (row.get("operation", "import") not in ("import", "consolidate") or row.get("excluded")
                or row.get("end_declared")
                or row.get("reason") not in ("idle", "unplugged", "terminal_level_missing")):
            continue
        token = _identity(row)
        if confirmed and instant(token) <= confirmed:
            continue
        if (session and token != session and session not in _fragments(row)
                and token not in state.get("fragments", ())):
            continue
        if _recent(instant(row.get("end") or row["last"]), now):
            return row
    return None


def _compose(out, config, offer):
    """Build the Companion App service data, excluding any personal identifier."""
    codes = [item.code for item in out.events]
    message = ("Une information sur la recharge est disponible dans Maison."
               if config["private"] else "\n".join(item.message for item in out.events))
    data = {"tag": "ev-" + secrets.token_hex(12)}
    if offer:
        data["actions"] = [{"action": offer["token"], "title": "Viser 100 % cette fois",
                            "authenticationRequired": True}]
    payload = {"title": "Maison · Véhicule", "message": message, "data": data}
    return [{"recipient": recipient, "created": out.now.isoformat(), "codes": codes,
             "payload": payload} for recipient in config["recipients"]]


def _advance(state, vehicle, preferences, report, diagnostics, now, celsius, temperature_at,
             response, zone, since):
    config = validate_alerts(preferences.get("notifications", default_alerts()))
    settings = _settings(preferences)
    mode = preferences.get("mode", "daily")
    target = settings.target(mode)
    permitted = _open(config, now, zone)
    muted = frozenset((set(TYPES) - set(config["types"])) | {"vacation_low"})
    out = Outbox(vehicle, now, state, settings.cooldown_min * MIN, muted)
    source = instant(report["last_source"]) if report.get("last_source") else None
    status, plug = report.get("state"), report.get("last_plug")
    charge, soc = report.get("last_charge"), report.get("last_soc")
    live = report.get("live") or {}
    pending = bool(diagnostics.get("pending") or report.get("deferred"))
    fresh = (diagnostics.get("active") and diagnostics.get("data_available")
             and status not in ("stale", "unavailable", "conflict")
             and _recent(source, now) and soc is not None and not pending)
    # A user-confirmed stop is an audit event, not a notification. Keep its
    # watermark in the same transaction as the alert keys, even after restart.
    confirmed = instant(state["confirmed_until"]) if state.get("confirmed_until") else None
    if report.get("manual_end"):
        manual = report["manual_end"]
        end = max(instant(manual["end"]), instant(manual.get("observed") or manual["end"]))
        if confirmed is None or end > confirmed:
            confirmed = end
            state["confirmed_until"] = end.isoformat()
    if confirmed:
        if state.get("session") and instant(state["session"]) <= confirmed:
            for name in ("session", "contact", "offer", "override_start", "awaiting_end", "fragments"):
                state.pop(name, None)
        if ((source and source <= confirmed)
                or (live.get("start") is not None and instant(_identity(live)) <= confirmed)):
            return [], "refused" if response is not None else None, (
                100 if state.get("override_start") else target)
    if source and state.get("latest_source") and source < instant(state["latest_source"]):
        # A reordered snapshot cannot restore a past session, consume an offer,
        # or rearm a battery band. A corrected packet at equal time remains valid.
        state.pop("offer", None)
        return [], "refused" if response is not None else None, (
            100 if state.get("override_start") else target)
    if fresh:
        state["latest_source"] = source.isoformat()
    active = (fresh and status == "charging" and plug == "plugged"
              and charge == "charge_in_progress" and live.get("start") is not None)
    terminal = (_terminal(report, now, state, confirmed)
                if fresh and status in ("idle", "unplugged") else None)
    # A deferred terminal can settle after the initial, non-delivering cycle.
    # Latch its keys too, but never enqueue a historical alert or offer.
    if since and fresh and source <= since:
        permitted = False
    if terminal:
        token = _reconcile(state, out, terminal)
        if (since and token != state.get("closed")
                and instant(terminal.get("end") or terminal["last"]) <= since):
            permitted = False
    elif live.get("start") is not None and not pending:
        token = _reconcile(state, out, live)
    if active:
        state["session"] = token
        if state.pop("awaiting_end", None) == token:
            # A resumed, previously unannounced interruption can still finish.
            state.pop("closed", None)
        state["contact"] = source.isoformat()
    session = state.get("session")
    valid_plan = (mode == "daily" and target < 100 and settings.long_distance == 100
                  and state.get("override_start") == session and session is not None)
    if not valid_plan:
        state.pop("override_start", None)
    may_offer = (active and live.get("location") == "home" and soc < 100
                 and mode == "daily" and settings.long_distance == 100 and target < 100
                 and permitted and "override" not in muted and not valid_plan)
    previous = state.get("offer")
    if previous and (not may_offer or previous["session"] != session or previous["target"] != target
                     or previous["config"] != config or source < instant(previous["source"])
                     or not _recent(instant(previous["created"]), now, 5*MIN)):
        state.pop("offer")
    reply = None
    if response is not None:
        reply = "refused"
        if state.get("offer") and response == state["offer"]["token"]:
            state["override_start"] = session
            reply = "accepted"
            out.add("override", "Objectif indicatif porté à 100 % pour cette recharge.",
                    key=f"{session}-100")
            state.pop("offer")
    if state.get("override_start"):
        target = 100

    if fresh:
        temp = None
        if config["temperature"] and celsius is not None and temperature_at is not None:
            temp = Decimal(str(celsius))
            if not temp.is_finite() or not -90 <= temp <= 65:
                temp = None
        ctx = Context(mode=mode, celsius=temp, temperature_at=temperature_at if temp is not None else None)
        level = _battery_alerts(soc, settings, ctx, mode, now, out, state.get("severity", 0))
        state["severity"] = level
        if active:
            # On replay after an outage the SOC may be fresh while the first
            # observation belongs to an earlier hour. Do not backfill a start.
            if _recent(instant(session), now) and (not since or instant(session) > since):
                out.add("started", f"Recharge détectée à {soc} %.", key=session)
            _goal(out, session, soc, target, settings, True)
        elif status == "waiting":
            state.pop("contact", None)
            if session and session != state.get("closed"):
                _goal(out, session, soc, target, settings, False)
        elif status in ("idle", "unplugged"):
            # A later unplug or mode change must not reclassify this terminal,
            # e.g. as "finished" after an interruption, or a new daily goal
            # after an exceptional trip has already been completed.
            if terminal and token != state.get("closed"):
                session = token
                state["session"] = state["closed"] = session
                final = terminal.get("end_soc")
                if final is not None:
                    final = Decimal(str(final))
                    _goal(out, session, final, target, settings, False)
                if (status == "idle" and plug == "plugged" and charge == "not_in_charge"
                        and final is not None and final < target and mode != "manual"):
                    out.add("interrupted", f"Arrêt sous l’objectif à {final} %, câble branché.",
                            key=session)
                    if "interrupted" in muted:
                        # The four-alert profile did not announce an interruption.
                        # Wait for explicit evidence before announcing a finish.
                        state["awaiting_end"] = session
                else:
                    out.add("finished", "Fin de recharge observée.", key=session)
            if (session and state.get("awaiting_end") == session
                    and (charge == "charge_ended" or plug == "unplugged")):
                out.add("finished", "Fin de recharge observée.", key=session)
                state.pop("awaiting_end")
            state.pop("contact", None)
            if status == "unplugged" and plug == "unplugged" and session:
                out.add("unplugged", "Câble débranché.", key=session)
                state.pop("session", None)
                state.pop("override_start", None)
                target = settings.target(mode)
    elif session and state.get("contact") and not pending:
        lost = instant(state["contact"]) + MAX_AGE
        if now >= lost and (not since or lost > since):
            out.add("offline", "Aucune donnée récente pendant la recharge. Vérifier la connexion.",
                    key=session)

    state.update(active=out.conditions, last=out.last, scoped=out.scoped)
    if not permitted or not out.events:
        return [], reply, target
    state.pop("offer", None)
    if (may_offer and reply != "accepted"
            and any(item.code in ("prealert", "target") for item in out.events)):
        state["offer"] = {"token": "EV_TRIP_" + secrets.token_urlsafe(24), "session": session,
                          "target": target, "created": now.isoformat(),
                          "source": source.isoformat(), "config": config}
    return _compose(out, config, state.get("offer")), reply, target


def alert_tick(path, vehicle, preferences, report, diagnostics, now, celsius=None,
               temperature_at=None, response=None, zone=None, test_sink=None, since=None):
    """Process a collector snapshot atomically. An injected test sink only sees new proposals."""
    now = instant(now)
    since = instant(since) if since is not None else None
    if report.get("vehicle", vehicle) != vehicle:
        raise ValueError("Wrong vehicle")
    zone = zone or ZoneInfo(report["zone"])
    if isinstance(zone, str):
        zone = ZoneInfo(zone)
    with History(path) as store, store._transaction(vehicle):
        db = store.db
        db.execute("CREATE TABLE IF NOT EXISTS ev_alerts (vehicle TEXT PRIMARY KEY, state TEXT NOT NULL)")
        saved = db.execute("SELECT state FROM ev_alerts WHERE vehicle=?", (vehicle,)).fetchone()
        state = json.loads(saved[0]) if saved else {}
        if state.get("updated") and instant(state["updated"]) > now:
            raise ValueError("Clock rollback")
        new, reply, target = _advance(state, vehicle, preferences, report, diagnostics, now,
                                      celsius, temperature_at, response, zone, since)
        config = preferences.get("notifications", default_alerts())
        previous = [item for item in state.get("queue", ()) if item["recipient"] in config["recipients"]]
        if config["private"] and not state.get("private"):
            previous = []
        state["private"] = config["private"]
        state["queue"] = (new + previous)[:MAX_QUEUE]
        if not saved or state != json.loads(saved[0]):
            state["updated"] = now.isoformat()
            db.execute("INSERT OR REPLACE INTO ev_alerts VALUES (?,?)",
                       (vehicle, json.dumps(state, allow_nan=False)))
    if test_sink is not None:
        for item in new:
            test_sink("notify", item["recipient"], item["payload"])
    return {"queue": state["queue"], "reply": reply, "target": target,
            "offer": (state.get("offer") or {}).get("token"),
            "override_start": state.get("override_start")}
