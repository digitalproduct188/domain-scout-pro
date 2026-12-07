"""Domain checking, bulk analysis, text extraction and CSV export endpoints."""

from __future__ import annotations

import asyncio
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from typing import Any

from fastapi import APIRouter, Depends, Response

from ..config import get_settings
from ..schemas import (
    BulkRequest,
    BulkResponse,
    CheckRequest,
    DomainResult,
    ExportRequest,
    ExtractRequest,
    ExtractResponse,
    Summary,
)
from ..services.cache import cache as result_cache
from ..services.domain_scout import (
    DOMAIN_RE,
    check_domain,
    export_results_csv_text,
    extract_domains,
    extract_emails,
    normalize_domain,
)
from ..services.enrich import enrich_result
from ..services.rate_limit import RateInfo, rate_limit, rate_headers
from ..services.store import store as app_store

router = APIRouter(prefix=get_settings().API_V1_PREFIX, tags=["domains"])

MAX_BULK_WORKERS = 8


def _cache_key(domain: str, options: dict[str, Any]) -> str:
    timeout = int(options.get("timeout", 8) or 8)
    do_tlds = bool(options.get("do_tlds", True))
    return f"check:v1:{normalize_domain(domain)}:{timeout}:{int(do_tlds)}"


def _check_one(domain: str, options: dict[str, Any]) -> dict[str, Any]:
    """Check a single domain, reusing cached results when possible."""
    key = _cache_key(domain, options)
    cached = result_cache.get(key)
    if cached is not None:
        return cached
    raw = check_domain(domain, options)
    enriched = enrich_result(raw)
    result_cache.set(key, enriched, get_settings().CACHE_TTL_SECONDS)
    return enriched


def _run_bulk(domains: list[str], options: dict[str, Any]) -> list[dict[str, Any]]:
    """Run checks in parallel using a bounded thread pool."""
    if not domains:
        return []
    workers = min(MAX_BULK_WORKERS, len(domains))
    with ThreadPoolExecutor(max_workers=workers, thread_name_prefix="domain-check") as pool:
        return list(pool.map(_check_one, domains, [options] * len(domains)))


def _partition_domains(domains: list[str]) -> tuple[list[str], int, list[str]]:
    """Split a submitted list into valid unique domains, duplicates and invalid entries.

    Returns ``(valid, duplicates_removed, invalid)``. Order is preserved and a
    domain only counts as a duplicate after its first valid occurrence, so the
    caller can report exactly what was dropped before any network call.
    """
    seen: set[str] = set()
    valid: list[str] = []
    invalid: list[str] = []
    duplicates = 0
    for raw in domains:
        original = str(raw or "").strip()
        domain = normalize_domain(original)
        if not domain or not DOMAIN_RE.match(domain):
            if original:
                invalid.append(original[:253])
            continue
        if domain in seen:
            duplicates += 1
            continue
        seen.add(domain)
        valid.append(domain)
    return valid, duplicates, invalid


def _summary(results: list[dict[str, Any]]) -> Summary:
    counts = Counter(str(item.get("status") or "Unknown") for item in results)
    average = (
        round(sum(int(item.get("flip_score") or 0) for item in results) / len(results))
        if results
        else 0
    )
    return Summary(
        total=len(results),
        available=counts.get("Available", 0),
        for_sale=counts.get("For Sale", 0),
        parked=counts.get("Parked", 0),
        developed=counts.get("Developed", 0),
        expired=counts.get("Expired", 0),
        avg_score=average,
    )


@router.post("/check", response_model=DomainResult)
async def check(
    payload: CheckRequest,
    rate: RateInfo = Depends(rate_limit),
) -> DomainResult:
    """Analyze one domain without blocking the event loop."""
    options: dict[str, Any] = payload.options.model_dump()
    result = await asyncio.to_thread(_check_one, payload.domain, options)
    app_store.record_check(result)
    return DomainResult(**result)


@router.post("/bulk", response_model=BulkResponse)
async def bulk(
    payload: BulkRequest,
    rate: RateInfo = Depends(rate_limit),
) -> BulkResponse:
    """Analyze many domains in parallel and return aggregate counts."""
    options: dict[str, Any] = payload.options.model_dump()
    domains, duplicates, invalid = _partition_domains(payload.domains)
    raw_results = await asyncio.to_thread(_run_bulk, domains, options)

    for result in raw_results:
        app_store.record_check(result)

    return BulkResponse(
        results=[DomainResult(**result) for result in raw_results],
        summary=_summary(raw_results),
        duplicates_removed=duplicates,
        invalid_domains=invalid,
    )


@router.post("/extract", response_model=ExtractResponse)
async def extract(
    payload: ExtractRequest,
    rate: RateInfo = Depends(rate_limit),
) -> ExtractResponse:
    """Extract and de-duplicate domains and email addresses from free text."""
    domains, emails = await asyncio.gather(
        asyncio.to_thread(extract_domains, payload.text),
        asyncio.to_thread(extract_emails, payload.text),
    )
    unique_domains = list(dict.fromkeys(domains))
    unique_emails = list(dict.fromkeys(emails))
    return ExtractResponse(
        domains=unique_domains,
        emails=unique_emails,
        count=len(unique_domains),
    )


@router.post("/export")
async def export(
    payload: ExportRequest,
    rate: RateInfo = Depends(rate_limit),
) -> Response:
    """Return a text/csv attachment for checked results or a list of domains."""
    rows: list[dict[str, Any]] = []
    if payload.results:
        rows = [item.model_dump(mode="json") for item in payload.results]
    else:
        options: dict[str, Any] = payload.options.model_dump()
        domains, _duplicates, _invalid = _partition_domains(payload.domains)
        raw_results = await asyncio.to_thread(_run_bulk, domains, options)
        for result in raw_results:
            app_store.record_check(result)
        rows = raw_results

    csv_text = await asyncio.to_thread(export_results_csv_text, rows)
    headers = rate_headers(rate)
    headers["Content-Disposition"] = 'attachment; filename="domainscout-results.csv"'
    return Response(content=csv_text, media_type="text/csv; charset=utf-8", headers=headers)


__all__ = ["router"]
