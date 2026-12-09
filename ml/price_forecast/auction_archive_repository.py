"""SQLite repository for immutable aT auction response pages."""

from __future__ import annotations

import base64
import hashlib
import json
import os
import sqlite3
from contextlib import closing
from dataclasses import asdict
from datetime import date, datetime
from pathlib import Path
from typing import Callable

from .at_auction import (
    ADAPTER_VERSION, AuctionCodebook, AuctionEdition, AuctionError, AuctionQuery, PageCapture,
    parse_edition, validate_query,
)

SCHEMA = """
CREATE TABLE IF NOT EXISTS auction_editions (
    query TEXT NOT NULL,
    captured_at TEXT NOT NULL,
    source_sha256 TEXT NOT NULL,
    codebook_sha256 TEXT NOT NULL,
    adapter_version TEXT NOT NULL,
    pages TEXT NOT NULL,
    PRIMARY KEY (query, captured_at)
)
"""


def _query_key(query: AuctionQuery) -> str:
    return json.dumps(query.filters(), sort_keys=True)


def _codebook_key(codebook: AuctionCodebook) -> str:
    snapshot = {
        field: sorted(values) if isinstance(values, frozenset) else values
        for field, values in asdict(codebook).items()
    }
    return hashlib.sha256(json.dumps(snapshot, sort_keys=True).encode()).hexdigest()


def _parse_query(values: dict) -> AuctionQuery:
    return AuctionQuery(
        date.fromisoformat(values["trd_clcln_ymd"]), values["whsl_mrkt_cd"],
        values.get("corp_cd"), values.get("gds_mclsf_cd"),
        values.get("gds_lclsf_cd"), values.get("gds_sclsf_cd"),
    )


def _encode_pages(edition: AuctionEdition) -> str:
    return json.dumps([
        {
            "number": page.number,
            "size": page.size,
            "received_at": page.received_at.isoformat(),
            "payload": base64.b64encode(page.payload).decode("ascii"),
            "sha256": page.sha256,
        }
        for page in edition.captures
    ], separators=(",", ":"))


def _decode_edition(record: tuple[str, ...], codebook: AuctionCodebook) -> AuctionEdition:
    stored_query, captured_at, source_sha256, codebook_sha256, adapter_version, pages = record
    if codebook_sha256 != _codebook_key(codebook):
        raise AuctionError("Archived capture requires its original standard-code reference")
    if adapter_version != ADAPTER_VERSION:
        raise AuctionError("Archived capture requires a compatible adapter version")
    try:
        query = _parse_query(json.loads(stored_query))
        captures = []
        for page in json.loads(pages):
            capture = PageCapture(
                page["number"], page["size"], datetime.fromisoformat(page["received_at"]),
                base64.b64decode(page["payload"], validate=True),
            )
            if capture.sha256 != page["sha256"]:
                raise AuctionError("Archived page hash mismatch")
            captures.append(capture)
    except (TypeError, KeyError, json.JSONDecodeError, ValueError) as error:
        if isinstance(error, AuctionError):
            raise
        raise AuctionError("Malformed aT archive") from error
    edition = parse_edition(query, tuple(captures), codebook)
    if _query_key(query) != stored_query or edition.source_sha256 != source_sha256 or edition.available_at.isoformat() != captured_at:
        raise AuctionError("Archived request, hash or capture timestamp mismatch")
    return edition


def collect(
    path: Path,
    query: AuctionQuery,
    codebook: AuctionCodebook,
    fetch: Callable[[], AuctionEdition],
    *,
    refresh: bool = False,
) -> tuple[str, AuctionEdition]:
    """Reuse the latest complete exact request unless an explicit refresh is requested."""
    validate_query(query, codebook)
    try:
        descriptor = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    except FileExistsError:
        pass
    else:
        os.close(descriptor)
    with closing(sqlite3.connect(path, timeout=10)) as connection, connection:
        connection.execute(SCHEMA)
        # A second process waits or fails instead of also spending calls on this archive.
        connection.execute("BEGIN IMMEDIATE")
        previous = connection.execute(
            "SELECT query, captured_at, source_sha256, codebook_sha256, adapter_version, pages FROM auction_editions "
            "WHERE query = ? ORDER BY captured_at DESC LIMIT 1",
            (_query_key(query),),
        ).fetchone()
        existing = _decode_edition(previous, codebook) if previous is not None else None
        if existing is not None and not refresh:
            return "REUSED", existing
        candidate = fetch()
        verified = parse_edition(query, candidate.captures, codebook)
        if candidate != verified:
            raise AuctionError("Fetched edition does not match its captured pages")
        if existing is not None:
            if candidate.source_sha256 == existing.source_sha256:
                return "UNCHANGED", existing
            if candidate.available_at <= existing.available_at:
                raise AuctionError("A new capture must follow the previous capture")
        connection.execute(
            "INSERT INTO auction_editions VALUES (?, ?, ?, ?, ?, ?)",
            (_query_key(query), candidate.available_at.isoformat(), candidate.source_sha256,
             _codebook_key(codebook), ADAPTER_VERSION, _encode_pages(candidate)),
        )
        return "CAPTURED", candidate


def load_editions(path: Path, codebook: AuctionCodebook) -> tuple[AuctionEdition, ...]:
    with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)) as connection:
        rows = connection.execute(
            "SELECT query, captured_at, source_sha256, codebook_sha256, adapter_version, pages FROM auction_editions "
            "ORDER BY captured_at, query"
        )
        return tuple(_decode_edition(row, codebook) for row in rows)
