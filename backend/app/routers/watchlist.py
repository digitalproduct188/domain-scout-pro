"""Watchlist endpoints backed by the in-memory store."""

from __future__ import annotations

import asyncio

from fastapi import APIRouter, Depends, Header, HTTPException

from ..config import get_settings
from ..schemas import (
    DomainResult,
    OkResponse,
    WatchlistAddResponse,
    WatchlistRequest,
    WatchlistResponse,
)
from ..services.cache import cache as result_cache
from ..services.domain_scout import check_domain, normalize_domain
from ..services.enrich import enrich_result
from ..services.rate_limit import RateInfo, rate_limit
from ..services.store import store as app_store

router = APIRouter(prefix=get_settings().API_V1_PREFIX, tags=["watchlist"])


def watchlist_owner(
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
) -> str:
    """Require an API key and use it to namespace the watchlist.

    The store used to be a single global dictionary, so any client could read
    (and delete) every other user's watched domains. Entries are now scoped to
    the SHA-256 prefix of the caller's key.
    """
    key = (x_api_key or "").strip()
    if not key:
        raise HTTPException(
            status_code=401,
            detail="An X-API-Key header is required to sync a watchlist.",
        )
    return key


@router.get("/watchlist", response_model=WatchlistResponse)
async def list_watchlist(owner: str = Depends(watchlist_owner)) -> WatchlistResponse:
    """Return the watched domains belonging to the caller's API key."""
    items = app_store.list_watch(owner)
    return WatchlistResponse(items=[DomainResult(**item) for item in items])


@router.post("/watchlist", response_model=WatchlistAddResponse)
async def add_watchlist(
    payload: WatchlistRequest,
    rate: RateInfo = Depends(rate_limit),
    owner: str = Depends(watchlist_owner),
) -> WatchlistAddResponse:
    """Check a domain (cached when possible) and add it to the watchlist."""
    domain = normalize_domain(payload.domain)
    options = {"timeout": 8, "do_tlds": True}
    key = f"check:v1:{domain}:8:1"

    cached = result_cache.get(key)
    if cached is None:
        raw = await asyncio.to_thread(check_domain, domain, options)
        cached = enrich_result(raw)
        result_cache.set(key, cached, get_settings().CACHE_TTL_SECONDS)

    item = app_store.add_watch(cached, owner)
    return WatchlistAddResponse(ok=True, item=DomainResult(**item))


@router.delete("/watchlist/{domain:path}", response_model=OkResponse)
async def delete_watchlist(
    domain: str,
    owner: str = Depends(watchlist_owner),
) -> OkResponse:
    """Remove a domain from the caller's watchlist."""
    app_store.remove_watch(normalize_domain(domain), owner)
    return OkResponse(ok=True)


__all__ = ["router"]
