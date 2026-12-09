"""Offline rolling-origin evaluation of daily KRW/kg price baselines."""

from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
import math
from bisect import bisect_left, insort
from collections import defaultdict
from dataclasses import asdict
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
from statistics import fmean
from typing import Iterable

from .daily_price_input import (
    CSV_FIELDS as CSV_FIELDS,
    SERIES_FIELDS as SERIES_FIELDS,
    DailyPrice as DailyPrice,
    load_daily_prices as load_daily_prices,
)
from .incremental_planner import KST, Series


def _metrics(actual: list[float], predicted: list[float]) -> dict[str, float | None]:
    errors = [abs(observed - forecast) for observed, forecast in zip(actual, predicted, strict=True)]
    denominators = [observed + forecast for observed, forecast in zip(actual, predicted, strict=True)]
    total = math.fsum(actual)
    return {
        "mae_krw_per_kg": fmean(errors),
        "rmse_krw_per_kg": math.sqrt(fmean(error ** 2 for error in errors)),
        "smape_percent": fmean(
            2 * (error / denominator) if denominator else 0.0
            for error, denominator in zip(errors, denominators, strict=True)
        ) * 100,
        "wape_percent": math.fsum(errors) / total * 100 if total else None,
    }


def _score_predictions(predictions: list[dict], baselines: tuple[str, ...]) -> dict | None:
    if not predictions:
        return None
    actual_prices = [row["actual_krw_per_kg"] for row in predictions]
    return {
        name: _metrics(actual_prices, [row[f"{name}_krw_per_kg"] for row in predictions])
        for name in baselines
    }


def _evaluate_series(
    series: Series,
    versions: list[DailyPrice],
    start: date,
    end: date,
    horizon_days: int,
    window: int,
    seasonal_period_days: int,
) -> dict:
    # Each ordered version updates the price for its day at its own availability.
    actual_by_day = {row.trade_day: row.price_krw_per_kg for row in versions}
    history: dict[date, float] = {}
    ordered_days: list[date] = []
    next_version = 0
    no_actual_days = withdrawn_actual_days = insufficient_history_days = 0
    predictions = []
    seasonal_predictions = []
    for offset in range((end - start).days + 1):
        target = start + timedelta(days=offset)
        cutoff_day = target - timedelta(days=horizon_days - 1)
        cutoff = datetime.combine(cutoff_day, time.min, KST)
        while next_version < len(versions) and versions[next_version].available_at < cutoff:
            row = versions[next_version]
            next_version += 1
            if row.price_krw_per_kg is None:
                if row.trade_day in history:
                    del history[row.trade_day]
                    ordered_days.pop(bisect_left(ordered_days, row.trade_day))
                continue
            if row.trade_day not in history:
                insort(ordered_days, row.trade_day)
            history[row.trade_day] = row.price_krw_per_kg
        if target not in actual_by_day:
            no_actual_days += 1
            continue
        actual = actual_by_day[target]
        if actual is None:
            withdrawn_actual_days += 1
            continue
        stop = bisect_left(ordered_days, target)
        if stop < window:
            insufficient_history_days += 1
            continue
        prices = [history[day] for day in ordered_days[stop - window:stop]]
        prediction = {
            "trade_day": target.isoformat(),
            "history_cutoff_exclusive": cutoff.isoformat(),
            "latest_history_trade_day": ordered_days[stop - 1].isoformat(),
            "actual_krw_per_kg": actual,
            "latest_krw_per_kg": prices[-1],
            "moving_average_krw_per_kg": fmean(prices),
        }
        predictions.append(prediction)

        seasonal_ordinal = target.toordinal() - seasonal_period_days
        if seasonal_ordinal > 0:
            seasonal_day = date.fromordinal(seasonal_ordinal)
            seasonal_price = history.get(seasonal_day)
            if seasonal_price is not None:
                seasonal_predictions.append({
                    **prediction,
                    "seasonal_history_trade_day": seasonal_day.isoformat(),
                    "seasonal_naive_krw_per_kg": seasonal_price,
                })

    return {
        "series": asdict(series),
        "scored_days": len(predictions),
        "no_actual_days": no_actual_days,
        "withdrawn_actual_days": withdrawn_actual_days,
        "insufficient_history_days": insufficient_history_days,
        "metrics": _score_predictions(predictions, ("latest", "moving_average")),
        "predictions": predictions,
        "seasonal_comparison": {
            "scored_days": len(seasonal_predictions),
            "missing_seasonal_history_days": len(predictions) - len(seasonal_predictions),
            "metrics": _score_predictions(seasonal_predictions, ("latest", "moving_average", "seasonal_naive")),
            "predictions": seasonal_predictions,
        },
    }


def evaluate_baselines(
    rows: Iterable[DailyPrice],
    *,
    start: date,
    end: date,
    labels_as_of: datetime,
    horizon_days: int = 1,
    window: int = 7,
    seasonal_period_days: int = 7,
) -> dict:
    """Replay a fixed holdout and compare baselines on shared target dates."""
    if type(start) is not date or type(end) is not date or start > end:
        raise ValueError("Expected an inclusive holdout date range")
    if type(horizon_days) is not int or horizon_days < 1 or horizon_days > start.toordinal():
        raise ValueError("horizon_days must be a positive calendar-day lead")
    if type(window) is not int or window < 2:
        raise ValueError("window must contain at least two trade observations")
    if type(seasonal_period_days) is not int or seasonal_period_days < 1:
        raise ValueError("seasonal_period_days must be a positive number of calendar days")
    if (
        not isinstance(labels_as_of, datetime)
        or labels_as_of.utcoffset() is None
        or labels_as_of.astimezone(KST).date() <= end
    ):
        raise ValueError("labels_as_of must have an offset and follow the full holdout")
    labels_as_of = labels_as_of.astimezone(timezone.utc)

    versions_by_series: dict[Series, list[DailyPrice]] = defaultdict(list)
    seen: dict[tuple[Series, date, datetime], DailyPrice] = {}
    input_rows = duplicate_rows = after_labels_as_of_rows = 0
    for row in rows:
        input_rows += 1
        available_at = row.available_at.astimezone(timezone.utc)
        if available_at > labels_as_of:
            after_labels_as_of_rows += 1
            continue
        key = (row.series, row.trade_day, available_at)
        previous = seen.get(key)
        if previous is not None:
            if (row.price_krw_per_kg, row.trade_volume_kg) != (previous.price_krw_per_kg, previous.trade_volume_kg):
                raise ValueError(f"Conflicting price versions for {row.series!r} on {row.trade_day} at {key[2]}")
            duplicate_rows += 1
            continue
        seen[key] = row
        versions_by_series[row.series].append(row)

    return {
        "holdout_start": start.isoformat(),
        "holdout_end": end.isoformat(),
        "labels_as_of": labels_as_of.isoformat(),
        "horizon_days": horizon_days,
        "moving_average_window": window,
        "seasonal_period_days": seasonal_period_days,
        "input_rows": input_rows,
        "duplicate_rows": duplicate_rows,
        "after_labels_as_of_rows": after_labels_as_of_rows,
        "admitted_versions": len(seen),
        "series": [
            _evaluate_series(
                series, sorted(versions, key=lambda row: row.available_at.astimezone(timezone.utc)),
                start, end, horizon_days, window, seasonal_period_days,
            )
            for series, versions in sorted(versions_by_series.items(), key=lambda item: tuple(vars(item[0]).values()))
        ],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, required=True, help="Normalized versioned daily-price CSV")
    parser.add_argument("--start", type=date.fromisoformat, required=True)
    parser.add_argument("--end", type=date.fromisoformat, required=True)
    parser.add_argument("--labels-as-of", type=datetime.fromisoformat, required=True)
    parser.add_argument("--horizon-days", type=int, default=1, help="Calendar days from the KST origin day to the target")
    parser.add_argument("--window", type=int, default=7, help="Number of distinct trade observations for the moving average")
    parser.add_argument("--seasonal-period-days", type=int, default=7,
                        help="Exact calendar-day lag for the seasonal baseline")
    args = parser.parse_args()

    try:
        source = args.data.read_bytes()
        rows = load_daily_prices(io.StringIO(source.decode("utf-8-sig"), newline=""))
        report = evaluate_baselines(
            rows, start=args.start, end=args.end, labels_as_of=args.labels_as_of,
            horizon_days=args.horizon_days, window=args.window, seasonal_period_days=args.seasonal_period_days,
        )
        report["input_sha256"] = hashlib.sha256(source).hexdigest()
        print(json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False))
    except (OSError, ValueError, OverflowError, csv.Error) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
