import csv
import hashlib
import io
import json
import subprocess
import sys
import unittest
from datetime import date, datetime, time
from pathlib import Path
from tempfile import TemporaryDirectory

from ml.price_forecast import price_snapshot_preflight
from ml.price_forecast.daily_price_input import SERIES_FIELDS
from ml.price_forecast.incremental_planner import KST


LABELS_AS_OF = datetime(2026, 1, 10, tzinfo=KST)
CSV_FIELDS = (
    *SERIES_FIELDS, "trade_day", "available_at", "status", "price_krw_per_kg", "trade_volume_kg", "source_sha256"
)
SERIES = {
    "provider": "test",
    "market": "001",
    "corporation": "002",
    "product": "003",
    "origin": "004",
    "cultivar": "005",
    "grade": "006",
    "unit": "kg|2|box",
}


def daily_row(day, *, available=None, status="TRADED", price=10, **series):
    trade_day = date(2026, 1, day)
    return {
        **SERIES,
        **series,
        "trade_day": trade_day.isoformat(),
        "available_at": (available or datetime.combine(trade_day, time(18), KST)).isoformat(),
        "status": status,
        "price_krw_per_kg": price if status == "TRADED" else "",
        "trade_volume_kg": 5 if status == "TRADED" else "",
        "source_sha256": "a" * 64,
    }


class PriceTrainingContractTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.work = Path(temp.name)
        self.path = self.work / "prices.csv"

    def freeze(self, *rows):
        buffer = io.StringIO(newline="")
        writer = csv.DictWriter(buffer, fieldnames=CSV_FIELDS)
        writer.writeheader()
        writer.writerows(rows)
        payload = buffer.getvalue().encode()
        self.path.write_bytes(payload)
        return hashlib.sha256(payload).hexdigest()

    def test_training_input_preserves_codes_and_uses_fixed_bytes(self):
        digest = self.freeze(daily_row(2), daily_row(1))
        rows = price_snapshot_preflight.load_training_prices(self.path, digest, LABELS_AS_OF)
        self.assertEqual([row.trade_day.day for row in rows], [1, 2])
        self.assertEqual(rows[0].series.market, "001")
        self.path.write_bytes(self.path.read_bytes() + b"\n")
        with self.assertRaisesRegex(ValueError, "SHA-256"):
            price_snapshot_preflight.load_training_prices(self.path, digest, LABELS_AS_OF)

    def test_training_rejects_late_and_unavailable_versions(self):
        cases = [
            (daily_row(1, available=datetime(2026, 1, 2, tzinfo=KST)), "KST trade day"),
            (daily_row(10), "open or unavailable"),
            (daily_row(9, available=LABELS_AS_OF), "KST trade day"),
        ]
        for row, error in cases:
            with self.subTest(row=row), self.assertRaisesRegex(ValueError, error):
                price_snapshot_preflight.load_training_prices(self.path, self.freeze(row), LABELS_AS_OF)
        with self.assertRaisesRegex(ValueError, "UTC offset"):
            price_snapshot_preflight.load_training_prices(self.path, self.freeze(daily_row(1)), datetime(2026, 1, 10))

    def test_training_rejects_revisions_and_withdrawals(self):
        revision = daily_row(1, available=datetime(2026, 1, 1, 20, tzinfo=KST), price=30)
        for rows in ((daily_row(1), revision), (daily_row(1, status="WITHDRAWN"),)):
            with self.subTest(rows=rows), self.assertRaisesRegex(ValueError, "one non-withdrawn version"):
                price_snapshot_preflight.load_training_prices(self.path, self.freeze(*rows), LABELS_AS_OF)

    def test_market_and_origin_codes_distinguish_independent_series(self):
        digest = self.freeze(daily_row(1), daily_row(1, market="009"), daily_row(1, origin="009"))
        rows = price_snapshot_preflight.load_training_prices(self.path, digest, LABELS_AS_OF)
        self.assertEqual({(r.series.market, r.series.origin) for r in rows},
                         {("001", "004"), ("009", "004"), ("001", "009")})

    def test_main_reports_only_input_eligibility_and_never_writes(self):
        digest = self.freeze(daily_row(1), daily_row(3))
        before = self.path.read_bytes(), self.path.stat().st_mtime_ns
        def run(digest, asof):
            return subprocess.run(
                [sys.executable, "-m", "ml.price_forecast.price_snapshot_preflight",
                 "--data", str(self.path), "--input-sha256", digest, "--labels-as-of", asof],
                capture_output=True, text=True,
            )
        valid = run(digest, LABELS_AS_OF.isoformat())
        self.assertEqual(valid.returncode, 0, valid.stderr)
        report = json.loads(valid.stdout)
        self.assertEqual(report["status"], "SNAPSHOT_INPUT_VALIDATED")
        self.assertEqual((report["rows"], report["series"], report["excluded_rows"]), (2, 1, 0))
        self.assertFalse(report["splits_verified"])
        self.assertFalse(report["training_performed"])
        invalid = run("0" * 64, LABELS_AS_OF.isoformat())
        self.assertEqual(invalid.returncode, 1)
        self.assertEqual(json.loads(invalid.stdout)["status"], "INPUT_REJECTED")
        self.assertEqual((self.path.read_bytes(), self.path.stat().st_mtime_ns), before)
        self.assertEqual(list(self.work.iterdir()), [self.path])

    def test_empty_input_is_not_eligible(self):
        with self.assertRaisesRegex(ValueError, "No price history"):
            price_snapshot_preflight.load_training_prices(self.path, self.freeze(), LABELS_AS_OF)


if __name__ == "__main__":
    unittest.main()
