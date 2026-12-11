"""Load the existing price-training configuration and normalize input files."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
import yaml


LEGACY_CONFIG = Path(__file__).resolve().with_name("config.yaml")
DEFAULT_CONFIG = LEGACY_CONFIG.parents[2] / "configs" / "price_forecast.yaml"


def load_config(path: str | Path) -> dict[str, Any]:
    source = Path(path)
    if not source.exists() and source.resolve() == LEGACY_CONFIG:
        source = DEFAULT_CONFIG
    with source.open("r", encoding="utf-8") as handle:
        return yaml.safe_load(handle)


def _parse_numeric_column(frame: pd.DataFrame, column: str) -> pd.Series:
    values = pd.to_numeric(frame[column], errors="coerce")
    infinite_count = int(np.isinf(values).sum())
    if infinite_count:
        raise ValueError(f"{column} 열에 무한대가 {infinite_count}건 있습니다. 원본 값을 확인하세요.")
    return values


def load_price_data(path: str | Path, config: dict[str, Any]) -> pd.DataFrame:
    source = Path(path)
    data = config["data"]
    date_col = data["date_column"]
    target_col = data["target_column"]
    groups = data["group_columns"]
    # Identifiers such as "001" are not numbers: inference can merge distinct series.
    frame = (
        pd.read_parquet(source)
        if source.suffix.lower() in {".parquet", ".pq"}
        else pd.read_csv(source, dtype={column: "string" for column in groups})
    )
    required = [date_col, target_col, *groups]
    missing = [column for column in required if column not in frame.columns]
    if missing:
        raise ValueError(f"필수 열 누락: {', '.join(missing)}")

    frame[date_col] = pd.to_datetime(frame[date_col], errors="raise").dt.normalize()
    frame[target_col] = _parse_numeric_column(frame, target_col)
    for column in groups:
        frame[column] = frame[column].fillna("UNKNOWN").astype(str)
    for column in data.get("observed_numeric_columns", []):
        if column not in frame.columns:
            frame[column] = np.nan
        frame[column] = _parse_numeric_column(frame, column)

    frame = frame.dropna(subset=[target_col]).sort_values([*groups, date_col]).reset_index(drop=True)
    duplicate = frame.duplicated([*groups, date_col], keep=False)
    if duplicate.any():
        keys = frame.loc[duplicate, [*groups, date_col]].head(5).to_dict("records")
        raise ValueError(f"시계열 키가 중복되었습니다. 집계 단위를 먼저 통일하세요: {keys}")
    if (frame[target_col] < 0).any():
        raise ValueError("가격은 0보다 작을 수 없습니다.")
    return frame
