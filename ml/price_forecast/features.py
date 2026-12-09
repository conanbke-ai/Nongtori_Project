"""Price feature calculations and compatible training-input imports."""

from __future__ import annotations

from typing import Any

import pandas as pd

if __package__:
    from .training_input import DEFAULT_CONFIG, LEGACY_CONFIG, load_config, load_price_data
else:
    from training_input import DEFAULT_CONFIG, LEGACY_CONFIG, load_config, load_price_data


def add_calendar_features(frame: pd.DataFrame, date_col: str) -> pd.DataFrame:
    result = frame.copy()
    date = result[date_col]
    result["day_of_week"] = date.dt.dayofweek.astype("int16")
    result["month"] = date.dt.month.astype("int16")
    result["day_of_year"] = date.dt.dayofyear.astype("int16")
    result["week_of_year"] = date.dt.isocalendar().week.astype("int16")
    result["is_weekend"] = (date.dt.dayofweek >= 5).astype("int8")
    if "is_holiday" not in result.columns:
        result["is_holiday"] = 0
    result["is_holiday"] = result["is_holiday"].fillna(0).astype("int8")
    return result


def add_lag_features(frame: pd.DataFrame, config: dict[str, Any]) -> pd.DataFrame:
    data = config["data"]
    date_col = data["date_column"]
    target_col = data["target_column"]
    groups = data["group_columns"]
    result = add_calendar_features(frame, date_col)
    grouped = result.groupby(groups, observed=True, sort=False)[target_col]

    for lag in (1, 2, 3, 7, 14, 28, 56):
        result[f"price_lag_{lag}"] = grouped.shift(lag)
    shifted = grouped.shift(1)
    for window in (3, 7, 14, 28):
        result[f"price_roll_mean_{window}"] = shifted.groupby(
            [result[column] for column in groups], observed=True, sort=False
        ).transform(lambda series: series.rolling(window, min_periods=2).mean())
        result[f"price_roll_std_{window}"] = shifted.groupby(
            [result[column] for column in groups], observed=True, sort=False
        ).transform(lambda series: series.rolling(window, min_periods=2).std())
    return result


def temporal_split(frame: pd.DataFrame, date_col: str, holdout_days: int) -> tuple[pd.DataFrame, pd.DataFrame, pd.Timestamp]:
    latest = frame[date_col].max()
    cutoff = latest - pd.Timedelta(days=holdout_days)
    train = frame.loc[frame[date_col] <= cutoff].copy()
    valid = frame.loc[frame[date_col] > cutoff].copy()
    if train.empty or valid.empty:
        raise ValueError("시간순 검증을 위한 학습/검증 기간이 부족합니다.")
    return train, valid, cutoff
