"""Network-free contract tests for the aT HTTPS boundary."""

import unittest
from unittest.mock import patch
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlsplit

from ml.price_forecast.at_auction import AuctionError, ENDPOINT, https_transport as legacy_transport
from ml.price_forecast.at_auction_transport import https_transport

ADAPTER = "ml.price_forecast.at_auction_transport"
FAKE_KEY = "fake + key/?"


class AuctionTransportTests(unittest.TestCase):
    def test_legacy_and_direct_paths_preserve_url_request_limit_throttle_and_redirect(self):
        for factory in (legacy_transport, https_transport):
            with (
                self.subTest(factory=factory),
                patch(f"{ADAPTER}.build_opener") as build,
                patch(f"{ADAPTER}.monotonic", side_effect=[10, 10, 10.5, 12]),
                patch(f"{ADAPTER}.sleep") as wait,
                patch(f"{ADAPTER}.MAX_PAGE_BYTES", 4),
            ):
                opener = build.return_value
                handle = opener.open.return_value.__enter__.return_value
                handle.read.return_value = b"1234"
                get = factory(FAKE_KEY, 2.0)
                self.assertEqual(get({"pageNo": "1", "serviceKey": "ignored"}), b"1234")
                self.assertEqual(get({"pageNo": "2"}), b"1234")
                handler = build.call_args.args[0]
                self.assertIsNone(handler.redirect_request(None, None, 302, "", {}, "https://invalid.example"))
                wait.assert_called_once_with(1.5)
                self.assertEqual(handle.read.call_count, 2)
                handle.read.assert_called_with(5)
                for index, call in enumerate(opener.open.call_args_list, 1):
                    request = call.args[0]
                    parts = urlsplit(request.full_url)
                    self.assertEqual(parts._replace(query="").geturl(), ENDPOINT)
                    self.assertEqual(parse_qs(parts.query), {"pageNo": [str(index)], "serviceKey": [FAKE_KEY]})
                    self.assertEqual(request.get_header("Accept"), "application/json")
                    self.assertEqual(call.kwargs, {"timeout": 30})

    def test_config_validation_precedes_opening_and_errors_do_not_disclose_key(self):
        with patch(f"{ADAPTER}.build_opener") as build:
            for key, interval in ((None, 1), ("", 1), (" bad", 1), ("a", 0), ("a", float("nan")), ("a", float("inf"))):
                with self.subTest(key=key, interval=interval), self.assertRaises(AuctionError):
                    https_transport(key, interval)
            build.assert_not_called()
            opener = build.return_value
            for failure, expected in (
                (HTTPError("https://invalid.example/key", 403, FAKE_KEY, {}, None), "aT HTTP status 403"),
                (URLError(FAKE_KEY), "aT connection failed"),
                (OSError(FAKE_KEY), "aT connection failed"),
            ):
                with self.subTest(expected=expected):
                    opener.open.side_effect = failure
                    with self.assertRaises(AuctionError) as err:
                        https_transport(FAKE_KEY, 1)({})
                    self.assertEqual(str(err.exception), expected)
                    self.assertTrue(err.exception.__suppress_context__)

    def test_oversized_page_is_rejected(self):
        with patch(f"{ADAPTER}.build_opener") as build, patch(f"{ADAPTER}.MAX_PAGE_BYTES", 4):
            handle = build.return_value.open.return_value.__enter__.return_value
            handle.read.return_value = b"12345"
            with self.assertRaisesRegex(AuctionError, "aT page exceeds response size limit"):
                https_transport(FAKE_KEY, 1)({})
            handle.read.assert_called_once_with(5)
