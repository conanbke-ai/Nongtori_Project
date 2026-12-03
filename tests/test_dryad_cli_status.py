"""Offline regression tests for Dryad command exit status."""

import contextlib
import io
import json
import socket
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from ml.data_pipeline import cli


class DryadCliStatusTests(unittest.TestCase):
    def test_standalone_and_combined_audit_accept_same_image_statuses(self):
        for status, expected in (
            ("JOIN_VERIFIED", 0),
            ("PUBLISHED_SUBSET_VERIFIED", 0),
            ("PUBLISHED_SUBSET_VERIFIED_WITH_VIEW_EXCEPTIONS", 0),
            ("JOIN_REVIEW_REQUIRED", 2),
            ("UNKNOWN_STATUS", 2),
        ):
            with self.subTest(status=status), tempfile.TemporaryDirectory() as folder:
                root = Path(folder)
                datasheet = root / "fixture.xlsx"
                datasheet.touch()
                output = root / "image-join.json"
                weight_report = root / "weight.json"
                report = {"audit": {"status": status}}
                with (
                    patch.object(socket.socket, "connect", side_effect=AssertionError("network disabled")),
                    patch.object(cli, "audit_remote_picture_archives", return_value=report),
                    patch.object(cli, "resolve_manifest", return_value=({}, [])),
                    patch.object(cli, "write_manifest_inventory_from_records", return_value={
                        "file_count": 0, "picture_archive_count": 0, "scan_archive_count": 0,
                    }),
                    patch.object(cli, "ensure_datasheet", return_value={}),
                    patch.object(cli, "audit_datasheet", return_value={"status": "AUDITED_METADATA"}),
                    patch.object(cli, "load_cached_image_join_report", return_value=None),
                    contextlib.redirect_stdout(io.StringIO()),
                ):
                    with patch.object(sys, "argv", [
                        "nongtori-data", "dryad-image-join-audit", "--datasheet", str(datasheet),
                        "--output", str(output),
                    ]):
                        self.assertEqual(cli.main(), expected)
                        self.assertEqual(json.loads(output.read_text(encoding="utf-8")), report)
                    with patch.object(sys, "argv", [
                        "nongtori-data", "dryad-weight-audit", "--datasheet", str(datasheet),
                        "--output", str(weight_report), "--manifest-output", str(root / "manifest.json"),
                        "--image-join-output", str(output), "--skip-candidate-manifest",
                    ]):
                        self.assertEqual(cli.main(), expected)

    def test_standalone_access_error_still_returns_three(self):
        with (
            tempfile.TemporaryDirectory() as folder,
            patch.object(socket.socket, "connect", side_effect=AssertionError("network disabled")),
            patch.object(cli, "audit_remote_picture_archives", side_effect=cli.DryadAccessError("fixture")),
            contextlib.redirect_stdout(io.StringIO()),
        ):
            root = Path(folder)
            datasheet = root / "fixture.xlsx"
            datasheet.touch()
            output = root / "image-join.json"
            with patch.object(sys, "argv", [
                "nongtori-data", "dryad-image-join-audit", "--datasheet", str(datasheet),
                "--output", str(output),
            ]):
                self.assertEqual(cli.main(), 3)
            self.assertFalse(output.exists())
