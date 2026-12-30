"""Read a single local JSON replay on stdin. Monetary decimals stay unrounded."""

import json
import sys
from datetime import datetime
from decimal import Decimal
from zoneinfo import ZoneInfo

from .detection import Reading
from .pricing import Tariff
from .report import Evidence, statement


def _dated(row, *fields):
    result = dict(row)
    for key in fields:
        if result.get(key) is not None:
            result[key] = datetime.fromisoformat(result[key])
    return result


def run(stream):
    data = json.load(stream, parse_float=Decimal)
    data = _dated(data, "as_of")
    data["zone"] = ZoneInfo(data["zone"])
    data["readings"] = [Reading(**_dated(row, "source", "received", "remaining_at"))
                        for row in data["readings"]]
    data["tariffs"] = tuple(Tariff(**_dated(row, "since")) for row in data.get("tariffs", []))
    data["evidence"] = tuple(Evidence(**_dated(row, "start")) for row in data.get("evidence", []))
    return statement(**data)


def encode(value):
    if isinstance(value, Decimal):
        return str(value)
    if isinstance(value, datetime):
        return value.isoformat()
    raise TypeError("Unsupported output type")


if __name__ == "__main__":
    try:
        print(json.dumps(run(sys.stdin), default=encode, indent=2, allow_nan=False))
    except (ValueError, KeyError, TypeError, ArithmeticError, OverflowError):
        sys.exit("Invalid replay. Check dates, states, measurements and pricing inputs.")
