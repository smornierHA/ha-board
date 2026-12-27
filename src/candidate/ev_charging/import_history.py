"""Private JSON importer. No HA network connection or implicit command channel."""

from decimal import Decimal
import json
import sqlite3
import sys
from zoneinfo import ZoneInfo

from .adapter import instant
from .history import History, _encode, _policy
from .report import Evidence


def run(stream, path):
    data = json.load(stream, parse_float=Decimal)
    operation = data.pop("operation", "import")
    vehicle = data.pop("vehicle")
    with History(path) as db:
        if operation == "audit":
            return db.audit(vehicle, data["reference"])
        if operation == "add":
            ref = db.add(vehicle, **data["fields"])
            return db.audit(vehicle, ref)[-1]
        if operation in ("edit", "exclude", "restore"):
            ref = data["reference"]
            db.revise(vehicle, ref, data["expected_revision"], operation, **data.get("fields", {}))
            return db.audit(vehicle, ref)[-1]
        data["zone"] = ZoneInfo(data["zone"])
        data["as_of"] = instant(data["as_of"])
        if operation == "list":
            return db.report(vehicle, **data)
        if operation != "import":
            raise ValueError("Invalid operation")
        data["tariffs"] = _policy(data.get("tariffs", []))
        data["evidence"] = tuple(Evidence(**(row | {"start": instant(row["start"])}))
                                 for row in data.get("evidence", []))
        return db.import_states(vehicle=vehicle, **data)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Specify a private SQLite file and provide JSON on stdin.")
    try:
        print(json.dumps(run(sys.stdin, sys.argv[1]), default=_encode, indent=2, allow_nan=False))
    except (ValueError, KeyError, TypeError, ArithmeticError, OverflowError, AttributeError,
            sqlite3.Error, OSError):
        sys.exit("Import failed. Check input, revision, session intervals and private storage.")
