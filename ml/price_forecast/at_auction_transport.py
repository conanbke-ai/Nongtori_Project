"""Bounded HTTPS adapter for aT auction collection."""

from __future__ import annotations

import math
from time import monotonic, sleep
from typing import Callable
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener

from .at_auction import ENDPOINT, MAX_PAGE_BYTES, AuctionError


class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def https_transport(key: str, interval_seconds: float) -> Callable[[dict[str, str]], bytes]:
    if not isinstance(key, str) or not key or key != key.strip():
        raise AuctionError("An approved aT service key is required")
    if not math.isfinite(interval_seconds) or interval_seconds <= 0:
        raise AuctionError("An approved positive request interval is required")
    opener = build_opener(_NoRedirect())
    next_request = 0.0

    def get(params: dict[str, str]) -> bytes:
        nonlocal next_request
        if (wait := next_request - monotonic()) > 0:
            sleep(wait)
        request = Request(f"{ENDPOINT}?{urlencode({**params, 'serviceKey': key})}", headers={"Accept": "application/json"})
        try:
            next_request = monotonic() + interval_seconds
            with opener.open(request, timeout=30) as response:
                data = response.read(MAX_PAGE_BYTES + 1)
                if len(data) > MAX_PAGE_BYTES:
                    raise AuctionError("aT page exceeds response size limit")
                return data
        except HTTPError as error:
            raise AuctionError(f"aT HTTP status {error.code}") from None
        except (URLError, OSError):
            raise AuctionError("aT connection failed") from None

    return get
