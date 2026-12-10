"""Score forecasts for the same observed daily prices without model dependencies."""

from __future__ import annotations

import math
from statistics import fmean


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


def score_predictions(predictions: list[dict], baselines: tuple[str, ...]) -> dict | None:
    if not predictions:
        return None
    actual_prices = [row["actual_krw_per_kg"] for row in predictions]
    return {
        name: _metrics(actual_prices, [row[f"{name}_krw_per_kg"] for row in predictions])
        for name in baselines
    }
