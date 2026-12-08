"""Expired closeouts and aftermarket listings (optional, keys required)."""

from __future__ import annotations

import asyncio

from fastapi import APIRouter, Depends, HTTPException, Query

from ..config import get_settings
from ..schemas import ExpiredResponse
from ..services.expired import expired_configured, search_expired
from ..services.net import SourceError
from ..services.rate_limit import RateInfo, rate_limit

router = APIRouter(prefix=get_settings().API_V1_PREFIX, tags=["expired"])

UNAVAILABLE = (
    "ميزة النطاقات المنتهية/المعروضة غير مهيأة: "
    "تتطلب FEATURE_EXPIRED_ENABLED=true ومفاتيح Porkbun للقراءة فقط."
)


@router.get("/expired", response_model=ExpiredResponse)
async def expired(
    q: str = Query(default="", max_length=100),
    limit: int = Query(default=20, ge=1, le=50),
    source: str = Query(default="both", pattern="^(both|closeout|aftermarket)$"),
    rate: RateInfo = Depends(rate_limit),
) -> ExpiredResponse:
    """List live closeout/aftermarket domains, labelled with their source."""
    if not expired_configured():
        raise HTTPException(status_code=503, detail=UNAVAILABLE)
    try:
        data, cached = await asyncio.to_thread(search_expired, q.strip(), limit, source)
    except SourceError as exc:
        raise HTTPException(status_code=502, detail=f"تعذّر جلب القوائم: {exc}") from exc
    return ExpiredResponse(**data, cached=cached)


__all__ = ["router"]
