"""Summarize the latest retained charge in a consistent, private copy of a 0.4 ledger."""
import argparse
from datetime import datetime, UTC
import json
from pathlib import Path
import sqlite3
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from src.candidate.ev_charging.analysis import analyze


def inspect(path):
    db = sqlite3.connect(path.resolve(strict=True).as_uri() + "?mode=ro", uri=True)
    try:
        if db.execute("PRAGMA quick_check").fetchall() != [("ok",)]:
            raise ValueError("SQLite check failed")
        cars = db.execute("SELECT DISTINCT vehicle FROM ev_revisions").fetchall()
        if not cars:
            return None
        if len(cars) != 1:
            raise ValueError("Expected one vehicle per copy")
        records = [json.loads(r[0]) for r in db.execute(
            "SELECT document FROM ev_revisions AS r WHERE revision="
            "(SELECT MAX(revision) FROM ev_revisions WHERE reference=r.reference)")]
    finally:
        db.close()
    summary, _ = analyze(path, cars[0][0], {"history": records, "as_of": datetime.now(UTC)})
    return summary


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("copy", type=Path)
    print(json.dumps(inspect(cli.parse_args().copy), ensure_ascii=False, indent=2))
