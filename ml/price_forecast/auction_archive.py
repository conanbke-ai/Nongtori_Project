"""Immutable local aT captures and one explicitly bounded collection command."""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import sqlite3
import tempfile
from collections import Counter
from datetime import date, datetime
from pathlib import Path

from .at_auction import (
    ADAPTER_VERSION, AuctionCodebook, AuctionEdition, AuctionError, AuctionQuery,
    fetch_edition, load_codebook,
)
from .at_auction_transport import https_transport
from .auction_history import (
    WithdrawalEvidence, reconcile_auction_editions, write_daily_prices,
)

from .auction_population import summarize_population

from .auction_archive_repository import (
    SCHEMA as SCHEMA,
    _parse_query,
    collect as collect,
    load_editions as load_editions,
)


def _describe(edition: AuctionEdition) -> dict:
    return {
        "request": edition.query.filters(),
        "first_confirmed_available_at": edition.available_at.isoformat(),
        "source_sha256": edition.source_sha256,
        "standard_code_source_sha256": edition.code_evidence_sha256,
        "adapter_version": ADAPTER_VERSION,
        "page_hashes": [page.sha256 for page in edition.captures],
        "input_rows": edition.input_rows,
        "duplicate_rows": edition.duplicate_rows,
        "admitted_trades": len(edition.trades),
        "rejections": dict(Counter(row.reason for row in edition.rejections)),
    }


def _collect(args: argparse.Namespace, codebook: AuctionCodebook) -> dict:
    query = AuctionQuery(args.settlement_day, args.market, args.corporation, args.product,
                         args.category, args.cultivar)

    def fetch() -> AuctionEdition:
        transport = https_transport(os.environ.get("NONGTORI_AT_SERVICE_KEY"), args.interval_seconds)
        return fetch_edition(query, codebook, transport, size=args.page_size, max_pages=args.max_pages)

    status, edition = collect(args.archive, query, codebook, fetch, refresh=args.refresh)
    return {"status": status, **_describe(edition)}


def _read_withdrawals(manifest: Path) -> tuple[WithdrawalEvidence, ...]:
    try:
        entries = json.loads(manifest.read_bytes())
        if not isinstance(entries, list):
            raise ValueError
        confirmations = []
        for item in entries:
            query = _parse_query(item["query"])
            source = manifest.parent / item["evidence_file"]
            with source.open("rb") as evidence:
                digest = hashlib.file_digest(evidence, "sha256").hexdigest()
            if digest != item["source_sha256"]:
                raise AuctionError("Withdrawal evidence file hash mismatch")
            confirmations.append(WithdrawalEvidence(
                query, item["edition_sha256"], tuple(item["trade_id"]),
                datetime.fromisoformat(item["observed_at"]), digest,
                datetime.fromisoformat(item["edition_available_at"]) if "edition_available_at" in item else None,
            ))
        return tuple(confirmations)
    except (KeyError, TypeError, ValueError) as error:
        if isinstance(error, AuctionError):
            raise
        raise AuctionError("Malformed withdrawal manifest") from error


def _export(args: argparse.Namespace, codebook: AuctionCodebook) -> dict:
    target = (args.category, args.product, args.cultivar)
    if target not in codebook.products:
        raise AuctionError("Target cultivar is absent from the standard-code reference")
    editions = load_editions(args.archive, codebook)
    # A broad capture may have omitted target trades, so use the request scope.
    for edition in editions:
        query = edition.query
        if len(edition.captures) > 1 and all(
            selected is None or selected == requested
            for selected, requested in zip((query.category, query.product, query.cultivar), target)
        ):
            raise AuctionError(
                "CSV export withheld: a multi-page capture in the requested scope "
                "has no confirmed common provider edition"
            )
    withdrawals = _read_withdrawals(args.withdrawals) if args.withdrawals else ()
    history = reconcile_auction_editions(editions, withdrawals=withdrawals)
    product = f"{args.category}:{args.product}"
    prices = tuple(row for row in history.prices if (row.series.product, row.series.cultivar) == (product, args.cultivar))
    if not any(row.price_krw_per_kg is not None for row in prices):
        raise AuctionError("No eligible trade history for the requested cultivar")
    population = summarize_population(history, cultivar=args.cultivar, product=product)
    output = io.StringIO(newline="")
    write_daily_prices(output, prices)
    payload = output.getvalue().encode("utf-8")
    with tempfile.NamedTemporaryFile(dir=args.output.parent, delete=False) as temporary:
        staged = Path(temporary.name)
        try:
            temporary.write(payload)
            temporary.close()
            os.link(staged, args.output)  # Publish the completed file without replacing an existing export.
        finally:
            staged.unlink(missing_ok=True)
    return {
        "standard_code_source_sha256": codebook.evidence_sha256,
        "normalized_csv_sha256": hashlib.sha256(payload).hexdigest(),
        "normalized_rows": len(prices),
        "population": population,
        "counts": history.counts,
        "captures": [_describe(edition) for edition in editions],
        "source_manifest": history.manifest,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, required=True, help="Private local SQLite path")
    parser.add_argument("--codebook", type=Path, required=True, help="Normalized, code-exact reference JSON")
    parser.add_argument("--code-evidence", type=Path, required=True, help="Immutable standard-code source or source manifest")
    commands = parser.add_subparsers(dest="command", required=True)
    capture = commands.add_parser("collect", help="Collect one market and settlement date with an approved account budget")
    capture.add_argument("--settlement-day", required=True, type=date.fromisoformat)
    capture.add_argument("--market", required=True)
    capture.add_argument("--corporation")
    capture.add_argument("--category", help="aT large classification code")
    capture.add_argument("--product", help="aT middle classification code")
    capture.add_argument("--cultivar", help="aT small classification code")
    capture.add_argument("--page-size", type=int, default=100)
    capture.add_argument("--max-pages", required=True, type=int)
    capture.add_argument("--interval-seconds", required=True, type=float)
    capture.add_argument("--refresh", action="store_true", help="Explicit new capture for an existing exact request")
    commands.add_parser("inspect", help="Validate stored captures and report source coverage without calling aT")
    export = commands.add_parser("export", help="Export a verified, versioned cultivar history without calling aT")
    export.add_argument("--category", required=True)
    export.add_argument("--product", required=True)
    export.add_argument("--cultivar", required=True)
    export.add_argument("--withdrawals", type=Path)
    export.add_argument("--output", required=True, type=Path, help="New normalized CSV path")
    try:
        args = parser.parse_args()
        codebook = load_codebook(args.codebook.read_bytes())
        with args.code_evidence.open("rb") as evidence:
            if hashlib.file_digest(evidence, "sha256").hexdigest() != codebook.evidence_sha256:
                raise AuctionError("Standard-code source hash does not match its reference JSON")
        if args.command == "collect":
            report = _collect(args, codebook)
        elif args.command == "export":
            report = _export(args, codebook)
        else:
            report = {"editions": [_describe(edition) for edition in load_editions(args.archive, codebook)]}
        print(json.dumps(report, ensure_ascii=False, indent=2))
    except (ValueError, OSError, sqlite3.Error) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
