"""Synthetic compatibility checks; no data collection or estimator training."""

import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch


@unittest.skipUnless(
    all(importlib.util.find_spec(name) for name in ("numpy", "pandas", "yaml")),
    "Optional price-training input dependencies are not installed",
)
class PriceTrainingInputTests(unittest.TestCase):
    def setUp(self):
        from ml.price_forecast import features, training_input

        self.features = features
        self.training_input = training_input
        self.config = {
            "data": {
                "date_column": "day",
                "target_column": "price",
                "group_columns": ["market"],
                "observed_numeric_columns": ["volume"],
            },
        }

    def test_previous_imports_still_point_to_same_input_functions(self):
        for name in ("DEFAULT_CONFIG", "LEGACY_CONFIG", "load_config", "load_price_data"):
            self.assertIs(getattr(self.features, name), getattr(self.training_input, name))

    def test_csv_filters_and_normalizes_before_feature_calculation(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "prices.csv"
            path.write_text(
                "day,price,market\n"
                "2026-01-02T08:00:00,130,Jinju\n"
                "2026-01-01T08:00:00,100,Jinju\n"
                "2026-01-02T08:00:00,bad,Other\n",
                encoding="utf-8",
            )
            raw = self.training_input.load_price_data(path, self.config)

        self.assertEqual(raw["price"].tolist(), [100.0, 130.0])
        self.assertEqual(raw["day"].dt.hour.tolist(), [0, 0])
        self.assertTrue(raw["volume"].isna().all())
        prepared = self.features.add_lag_features(raw, self.config)
        self.assertEqual(prepared["price_lag_1"].iloc[1], 100.0)

    def test_csv_preserves_numeric_looking_series_keys_and_true_missing(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "prices.csv"
            path.write_text(
                "day,price,market,grade,volume\n"
                "2026-01-01,100,001,01,0\n"
                "2026-01-01,200,1,1,\n"
                "2026-01-02,130,001,01,10\n"
                "2026-01-02,9,,,\n",
                encoding="utf-8",
            )
            self.config["data"]["group_columns"].append("grade")
            prepared = self.features.add_lag_features(
                self.training_input.load_price_data(path, self.config), self.config
            )
        self.assertEqual(prepared[["market", "grade"]].values.tolist(),
                         [["001", "01"], ["001", "01"], ["1", "1"], ["UNKNOWN", "UNKNOWN"]])
        self.assertEqual(prepared["price"].tolist(), [100, 130, 200, 9])
        self.assertEqual(prepared["price_lag_1"].iloc[1], 100)
        self.assertTrue(prepared["price_lag_1"].iloc[[0, 2, 3]].isna().all())
        self.assertEqual(prepared["volume"].iloc[0], 0)
        self.assertTrue(prepared["volume"].iloc[2:].isna().all())

    def test_csv_still_rejects_exact_duplicate_keys(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "prices.csv"
            path.write_text("day,price,market\n2026-01-01,100,001\n2026-01-01,130,001\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "시계열 키가 중복"):
                self.training_input.load_price_data(path, self.config)

    def test_parquet_path_dispatch_normalizes_a_simulated_reader_result(self):
        import pandas as pd

        data = pd.DataFrame({"day": ["2026-01-01"], "price": ["10"], "market": [None]})
        for suffix in (".parquet", ".pq"):
            path = Path("synthetic" + suffix)
            with self.subTest(path=path), patch(
                "pandas.read_parquet", return_value=data.copy()
            ) as reader:
                normalized = self.training_input.load_price_data(path, self.config)
                reader.assert_called_once_with(path)
                self.assertEqual(normalized["market"].tolist(), ["UNKNOWN"])
                self.assertEqual(normalized["price"].tolist(), [10])

    def test_csv_rejects_infinite_target_and_observed_values(self):
        for column, price, volume in (
            ("price", "inf", "32"),
            ("price", "-inf", "32"),
            ("volume", "130", "inf"),
            ("volume", "130", "-inf"),
        ):
            with self.subTest(column=column, price=price, volume=volume):
                with tempfile.TemporaryDirectory() as tmp:
                    path = Path(tmp) / "prices.csv"
                    path.write_text(
                        "day,price,market,volume\n"
                        "2026-01-01,100,Jinju,30\n"
                        f"2026-01-02,{price},Jinju,{volume}\n",
                        encoding="utf-8",
                    )
                    with self.assertRaisesRegex(ValueError, f"{column}.*무한대"):
                        self.training_input.load_price_data(path, self.config)

    def test_parquet_reader_rejects_infinite_price(self):
        import pandas as pd

        data = pd.DataFrame(
            {"day": ["2026-01-01"], "price": [float("inf")], "market": ["Jinju"]}
        )
        with patch("pandas.read_parquet", return_value=data):
            with self.assertRaisesRegex(ValueError, "price.*무한대"):
                self.training_input.load_price_data(Path("synthetic.parquet"), self.config)

    def test_zero_and_missing_observation_keep_existing_meaning(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "prices.csv"
            path.write_text(
                "day,price,market,volume\n"
                "2026-01-01,0,Jinju,0\n"
                "2026-01-02,100,Jinju,\n",
                encoding="utf-8",
            )
            frame = self.training_input.load_price_data(path, self.config)
        self.assertEqual(frame["price"].tolist(), [0, 100])
        self.assertEqual(frame["volume"].iloc[0], 0)
        self.assertTrue(frame["volume"].isna().iloc[1])
