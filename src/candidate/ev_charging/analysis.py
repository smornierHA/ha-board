"""Session evidence from a local ledger. No cloud requests or inferred missing samples."""
from datetime import timedelta
from decimal import Decimal
from math import ceil
from pathlib import Path
import sqlite3
from statistics import median

from .adapter import instant, readings
from .detection import MAX_AGE, MAX_CLOCK_LEAD, explicit


def _minutes(delta):
    return round(delta.total_seconds() / 60, 2)


def _forecast(frames, now, report, target):
    """Use only the last continuous run of at most six recent charge cycles."""
    recent = []
    for frame in reversed(frames):
        if (explicit(frame) != "charging" or frame.soc is None
                or not -MAX_CLOCK_LEAD <= (frame.source_received or frame.received) - frame.source < MAX_AGE
                or (recent and (frame.soc > recent[-1].soc
                                or recent[-1].source - frame.source >= MAX_AGE))):
            break
        recent.append(frame)
        if len(recent) == 6:
            break
    if len(recent) < 3 or not timedelta() <= now - recent[0].source < MAX_AGE:
        return None
    latest, first = recent[0], recent[-1]
    elapsed = (latest.source - first.source).total_seconds()
    gain = float(latest.soc - first.soc)
    if elapsed < 300 or gain < 2 or latest.soc >= target or recent[1].soc == latest.soc:
        return None
    rate = 3600 * gain / elapsed
    if report.get("max_input_kw") and rate * float(report["capacity_kwh"]) > 100 * float(report["max_input_kw"]):
        return None
    estimate = latest.source + timedelta(seconds=3600 * float(target - latest.soc) / rate)
    if estimate <= now or estimate - now > timedelta(days=2):
        return None
    return dict(eta=estimate.isoformat(), minutes=ceil((estimate-now).total_seconds()/60),
                points_per_hour=round(rate, 2), target=int(target))


def _metric(value):
    return float(value) if value is not None else None


def analyze(path, vehicle, report, available=False, target=None):
    """Return the ongoing or most recent retained session, without exposing other vehicles."""
    live = report.get("live") or report.get("last_live")
    row = live or max((r for r in report.get("history", ()) if not r["excluded"]),
                      key=lambda r: instant(r["end"]), default=None)
    if not row:
        return None, None
    start = instant(row.get("declared_start") or row["start"]) if live else instant(row["start"])
    end = instant(row["last"] if live else row["end"])
    # Edits to the civil bounds do not manufacture new source points.
    original = row.get("original") or {}
    lower = instant(row.get("first_observed") or original.get("start") or start)
    upper = instant(original.get("end") or end)
    now = instant(report["as_of"])
    db = sqlite3.connect(Path(path).resolve().as_uri() + "?mode=ro", uri=True)
    try:
        # Keep the adapter's latched values and the actual reception order.
        raw = db.execute("SELECT received,field,value FROM ev_events WHERE vehicle=? "
                         "AND received<=? ORDER BY received,field",
                         (vehicle, now.isoformat(timespec="microseconds")))
        losses = 0

        def events():
            nonlocal losses
            for stamp, field, value in raw:
                at = instant(stamp)
                if lower <= at <= upper and field in ("soc", "plug", "charge", "source") and value is None:
                    losses += 1
                yield at, field, value

        distinct = {r.source: r for r in readings(events()) if lower <= r.source <= upper}
    finally:
        db.close()
    frames = [distinct[k] for k in sorted(distinct)]
    deltas = [b.source - a.source for a, b in zip(frames, frames[1:])]
    lag = [((r.source_received or r.received)-r.source).total_seconds() for r in frames]
    gaps = sum(d >= MAX_AGE for d in deltas)
    if row.get("reason") == "gap":
        gaps += 1  # the split was caused by a gap beyond the last trusted reading
    delayed = sum(s < -MAX_CLOCK_LEAD.total_seconds() or s >= MAX_AGE.total_seconds() for s in lag)
    q = row["quote"]
    analysis = dict(start=start.isoformat(), end=end.isoformat(), duration_min=_minutes(end-start),
                    live=bool(live), partial=row["partial"], reason=row["reason"],
                    start_soc=_metric(row.get("start_soc")), end_soc=_metric(row.get("end_soc")),
                    samples=len(frames), median_min=_minutes(median(deltas)) if deltas else None,
                    max_gap_min=_minutes(max(deltas)) if deltas else None, gaps=gaps, losses=losses,
                    delayed=delayed, lag_seconds=round(median(lag), 1) if lag else None,
                    location=row["location"], energy_source=q["energy_source"], cost_source=q["cost_source"],
                    grid_kwh=_metric(q["grid_kwh"]), euros=_metric(q["euros"]),
                    points=[dict(at=r.source.isoformat(), received=(r.source_received or r.received).isoformat(), soc=_metric(r.soc)) for r in frames])
    forecast = None
    if (available and live and report["state"] == "charging" and not delayed and not losses
            and frames and frames[-1].source == report["last_source"]):
        forecast = _forecast(frames, now, report, Decimal(str(target or report["target_soc"])))
    return analysis, forecast
