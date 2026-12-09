"""Validated CSV input contract for daily auction price observations."""

from __future__ import annotations

import csv
import math
from dataclasses import dataclass, fields
from datetime import date, datetime
from typing import Iterable

from .incremental_planner import KST, Series


@dataclass(frozen=True)
class DailyPrice:
    series: Series
    trade_day: date
    available_at: datetime
    price_krw_per_kg: float | None
    trade_volume_kg: float | None
    source_sha256: str

    def __post_init__(self) -> None:
        if not isinstance(self.series, Series) or type(self.trade_day) is not date:
            raise ValueError("Expected an exact series and trade date")
        if not isinstance(self.available_at, datetime) or self.available_at.utcoffset() is None:
            raise ValueError("available_at must have a UTC offset")
        if self.trade_day > self.available_at.astimezone(KST).date():
            raise ValueError("Date of availability precedes the trade day")
        if not isinstance(self.source_sha256, str) or len(self.source_sha256) != 64 or any(
            c not in "0123456789abcdef" for c in self.source_sha256
        ):
            raise ValueError("source_sha256 must be a lowercase SHA-256 digest")
        if self.price_krw_per_kg is None and self.trade_volume_kg is None:
            return  # An independently evidenced withdrawal of this day's observation.
        if self.price_krw_per_kg is None or not math.isfinite(self.price_krw_per_kg) or self.price_krw_per_kg < 0:
            raise ValueError("price_krw_per_kg must be finite and nonnegative")
        if self.trade_volume_kg is None or not math.isfinite(self.trade_volume_kg) or self.trade_volume_kg <= 0:
            raise ValueError("trade_volume_kg must be finite and positive")


SERIES_FIELDS = tuple(field.name for field in fields(Series))
CSV_FIELDS = frozenset(
    (*SERIES_FIELDS, "trade_day", "available_at", "status", "price_krw_per_kg", "trade_volume_kg", "source_sha256")
)


def load_daily_prices(stream: Iterable[str]) -> list[DailyPrice]:
    """Read normalized, versioned daily prices without coercing identifier strings."""
    reader = csv.DictReader(stream, strict=True)
    if reader.fieldnames is None or len(reader.fieldnames) != len(CSV_FIELDS) or set(reader.fieldnames) != CSV_FIELDS:
        raise ValueError("Expected exactly these CSV fields: " + ", ".join(sorted(CSV_FIELDS)))
    rows = []
    for row in reader:
        try:
            if None in row or None in row.values():
                raise ValueError("CSV row length differs from the header")
            trade_day = date.fromisoformat(row["trade_day"])
            if trade_day.isoformat() != row["trade_day"]:
                raise ValueError("trade_day must have YYYY-MM-DD format")
            price, volume = row["price_krw_per_kg"], row["trade_volume_kg"]
            status = row["status"]
            if status == "TRADED":
                price, volume = float(price), float(volume)
            elif status == "WITHDRAWN" and not price and not volume:
                price, volume = None, None
            else:
                raise ValueError("Expected TRADED with price and volume or WITHDRAWN with both fields empty")
            rows.append(DailyPrice(
                series=Series(**{name: row[name] for name in SERIES_FIELDS}),
                trade_day=trade_day,
                available_at=datetime.fromisoformat(row["available_at"]),
                price_krw_per_kg=price,
                trade_volume_kg=volume,
                source_sha256=row["source_sha256"],
            ))
        except ValueError as error:
            raise ValueError(f"CSV line {reader.line_num}: {error}") from error
    return rows
