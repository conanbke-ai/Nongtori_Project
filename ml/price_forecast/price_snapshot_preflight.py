"""Read-only preflight for the conservative single-edition candidate in #111."""
from __future__ import annotations

import argparse
import csv
from datetime import date, datetime, timezone
import hashlib
import io
import json
from pathlib import Path

from .daily_price_input import DailyPrice, SERIES_FIELDS, load_daily_prices
from .incremental_planner import KST, Series


def load_training_prices(path: Path, input_sha256: str, labels_as_of: datetime) -> list[DailyPrice]:
    """Admit frozen, single-edition histories for conservative candidate training."""
    if not isinstance(labels_as_of, datetime) or labels_as_of.utcoffset() is None:
        raise ValueError("labels_as_of must specify a UTC offset")
    labels_as_of = labels_as_of.astimezone(timezone.utc)
    labels_day = labels_as_of.astimezone(KST).date()
    payload = path.read_bytes()
    if hashlib.sha256(payload).hexdigest() != input_sha256:
        raise ValueError("Input SHA-256 does not match the frozen CSV")
    try:
        rows = load_daily_prices(io.StringIO(payload.decode("utf-8-sig"), newline=""))
    except csv.Error as error:
        raise ValueError("Invalid normalized price CSV") from error
    if not rows:
        raise ValueError("No price history in the frozen CSV")
    seen: set[tuple[Series, date]] = set()
    for row in rows:
        key = (row.series, row.trade_day)
        if row.available_at > labels_as_of or row.trade_day >= labels_day:
            raise ValueError("Training input contains an open or unavailable label at labels_as_of")
        if row.price_krw_per_kg is None or key in seen:
            raise ValueError("Candidate training requires one non-withdrawn version per series and trade day")
        if row.available_at.astimezone(KST).date() != row.trade_day:
            raise ValueError("Candidate training requires availability within the KST trade day")
        seen.add(key)
    return sorted(rows, key=lambda row: (tuple(getattr(row.series, name) for name in SERIES_FIELDS), row.trade_day))


def main() -> None:
    parser = argparse.ArgumentParser(description="Inspect frozen input only; does not split or train.")
    parser.add_argument("--data", type=Path, required=True)
    parser.add_argument("--input-sha256", required=True)
    parser.add_argument("--labels-as-of", type=datetime.fromisoformat, required=True)
    args = parser.parse_args()
    try:
        rows = load_training_prices(args.data, args.input_sha256, args.labels_as_of)
    except (OSError, ValueError) as exc:
        print(json.dumps({"status": "INPUT_REJECTED", "error": str(exc), "training_performed": False}))
        raise SystemExit(1) from exc
    print(json.dumps({
        "status": "SNAPSHOT_INPUT_VALIDATED",
        "scope": "conservative_single_edition_candidate_only",
        "input_sha256": args.input_sha256,
        "labels_as_of_kst": args.labels_as_of.astimezone(KST).isoformat(),
        "rows": len(rows),
        "excluded_rows": 0,
        "series": len({row.series for row in rows}),
        "first_trade_day": min(row.trade_day for row in rows).isoformat(),
        "last_trade_day": max(row.trade_day for row in rows).isoformat(),
        "splits_verified": False,
        "training_performed": False,
    }))


if __name__ == "__main__":
    main()
