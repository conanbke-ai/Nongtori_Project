"""Summarize exact series coverage from validated daily auction history."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import asdict
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .auction_history import AuctionHistory
    from .daily_price_input import DailyPrice
    from .incremental_planner import Series


def summarize_population(history: AuctionHistory, *, cultivar: str, product: str | None = None) -> dict:
    """Audit observed exact-Series coverage for a separately verified cultivar code."""
    if not isinstance(cultivar, str) or not cultivar or cultivar != cultivar.strip():
        raise ValueError("Expected an exact cultivar code from the provider's classification")
    by_series: dict[Series, list[DailyPrice]] = defaultdict(list)
    excluded_cultivar = excluded_product = 0
    for row in history.prices:
        if row.series.cultivar != cultivar:
            excluded_cultivar += 1
        elif product is not None and row.series.product != product:
            excluded_product += 1
        else:
            by_series[row.series].append(row)
    products = {series.product for series in by_series}
    if len(products) > 1:
        raise ValueError("Cultivar code is ambiguous across products; specify the verified product code")
    coverage = []
    for series, versions in sorted(by_series.items(), key=lambda item: tuple(vars(item[0]).values())):
        latest = {row.trade_day: row for row in versions}
        trade_days = sorted(day for day, row in latest.items() if row.price_krw_per_kg is not None)
        coverage.append({
            "series": asdict(series),
            "admitted_versions": len(versions),
            "observed_trade_days": len(trade_days),
            "withdrawn_trade_days": len(latest) - len(trade_days),
            "first_trade_day": trade_days[0].isoformat() if trade_days else None,
            "last_trade_day": trade_days[-1].isoformat() if trade_days else None,
            "first_available_at": min(row.available_at for row in versions).isoformat(),
            "last_available_at": max(row.available_at for row in versions).isoformat(),
        })
    return {
        "cultivar": cultivar,
        "product": product or next(iter(products), None),
        "availability_basis": "COMPLETE_RESPONSE_CAPTURE_AND_REQUIRED_WITHDRAWAL_EVIDENCE",
        "excluded_other_cultivar_versions": excluded_cultivar,
        "excluded_other_product_versions": excluded_product,
        "series": coverage,
    }
