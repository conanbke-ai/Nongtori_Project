import unittest

from ml.price_forecast.baseline_scoring import score_predictions


class BaselineScoringTests(unittest.TestCase):
    def test_models_share_the_same_observed_prices(self):
        rows = [
            {
                "actual_krw_per_kg": 10.0,
                "latest_krw_per_kg": 10.0,
                "moving_average_krw_per_kg": 20.0,
            },
            {
                "actual_krw_per_kg": 30.0,
                "latest_krw_per_kg": 20.0,
                "moving_average_krw_per_kg": 40.0,
            },
        ]
        scores = score_predictions(rows, ("latest", "moving_average"))
        self.assertEqual(list(scores), ["latest", "moving_average"])
        self.assertEqual(scores["latest"]["mae_krw_per_kg"], 5)
        self.assertAlmostEqual(scores["latest"]["rmse_krw_per_kg"], 50 ** 0.5)
        self.assertEqual(scores["latest"]["wape_percent"], 25)
        self.assertAlmostEqual(scores["latest"]["smape_percent"], 20)
        self.assertEqual(scores["moving_average"]["wape_percent"], 50)

    def test_zero_actual_total_and_empty_rows_remain_distinct(self):
        self.assertIsNone(score_predictions([], ("latest",)))
        for forecast, expected in ((0.0, 0.0), (10.0, 200.0)):
            with self.subTest(forecast=forecast):
                scores = score_predictions(
                    [{"actual_krw_per_kg": 0.0, "latest_krw_per_kg": forecast}],
                    ("latest",),
                )
                self.assertIsNone(scores["latest"]["wape_percent"])
                self.assertEqual(scores["latest"]["smape_percent"], expected)


if __name__ == "__main__":
    unittest.main()
