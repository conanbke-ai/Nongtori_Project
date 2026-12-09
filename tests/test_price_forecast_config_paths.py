"""CLI 경로 검증: 모델 패키지, 입력 파일, 학습 실행 없이 확인한다."""

import importlib.util
import os
from pathlib import Path
import runpy
import sys
import tempfile
from types import ModuleType
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
MODULE = ROOT / "ml" / "price_forecast"
DEFAULT = ROOT / "configs" / "price_forecast.yaml"


class StopBeforeDataRead(Exception):
    pass


def module(name, **members):
    result = ModuleType(name)
    result.__dict__.update(members)
    return result


def exercise(trainer, argv, yaml_loader):
    supplied = {}
    fake_modules = {
        "numpy": module("numpy"), "pandas": module("pandas"),
        "yaml": module("yaml", safe_load=yaml_loader),
        "joblib": module("joblib"), "catboost": module("catboost", CatBoostRegressor=None),
        "lightning": module("lightning"), "lightning.pytorch": module("lightning.pytorch"),
        "lightning.pytorch.callbacks": module("lightning.pytorch.callbacks", EarlyStopping=None, ModelCheckpoint=None),
        "torch": module("torch"),
        "pytorch_forecasting": module("pytorch_forecasting", GroupNormalizer=None, TemporalFusionTransformer=None, TimeSeriesDataSet=None),
        "pytorch_forecasting.metrics": module("pytorch_forecasting.metrics", QuantileLoss=None),
    }
    fake_modules["lightning"].pytorch = fake_modules["lightning.pytorch"]
    spec = importlib.util.spec_from_file_location("training_input", MODULE / "training_input.py")
    training_input = importlib.util.module_from_spec(spec)
    fake_modules["training_input"] = training_input
    feature_spec = importlib.util.spec_from_file_location("features", MODULE / "features.py")
    features = importlib.util.module_from_spec(feature_spec)
    fake_modules["features"] = features
    with patch.dict(sys.modules, fake_modules), patch.object(sys, "path", [str(MODULE), *sys.path]):
        spec.loader.exec_module(training_input)
        feature_spec.loader.exec_module(features)

        def stop(data, config):
            supplied.update(data=data, config=config)
            raise StopBeforeDataRead

        with patch.object(training_input, "load_price_data", stop), patch.object(sys, "argv", [trainer, "--data", "untouched.csv", "--output", "untouched", *argv]):
            try:
                runpy.run_path(str(MODULE / trainer), run_name="__main__")
            except StopBeforeDataRead:
                return supplied["config"]
    raise AssertionError("CLI did not reach the guarded data-read step")


class PriceForecastConfigPathTests(unittest.TestCase):
    def test_default_legacy_and_explicit_from_outside_repository(self):
        expected = DEFAULT.read_text(encoding="utf-8")
        cwd = Path.cwd()
        with tempfile.TemporaryDirectory() as d:
            os.chdir(d)
            try:
                Path("custom.yaml").write_text("custom: yes\n", encoding="utf-8")
                for trainer in ("train_catboost.py", "train_tft.py"):
                    for argv, wanted in (
                        ([], expected),
                        (["--config", str(MODULE / "config.yaml")], expected),
                        (["--config", "custom.yaml"], "custom: yes\n"),
                    ):
                        with self.subTest(trainer=trainer, argv=argv):
                            self.assertEqual(exercise(trainer, argv, lambda stream: stream.read()), wanted)
                self.assertFalse(Path("untouched").exists())
            finally:
                os.chdir(cwd)
