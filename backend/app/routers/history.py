"""Domain history endpoint (RDAP + Wayback + crt.sh)."""

from __future__ import annotations

import asyncio

from fastapi import APIRouter, Depends, HTTPException, Query

from ..config import get_settings
from ..schemas import HistoryResponse
from ..services.domain_scout import DOMAIN_RE, normalize_domain
from ..services.history import get_history
from ..services.rate_limit import RateInfo, rate_limit

router = APIRouter(prefix=get_settings().API_V1_PREFIX, tags=["history"])

UNAVAILABLE = (
    "ميزة سجل النطاق غير مهيأة على هذا الخادم (FEATURE_HISTORY_ENABLED)."
)


@router.get("/history", response_model=HistoryResponse)
async def history(
    domain: str = Query(..., min_length=3, max_length=253),
    rate: RateInfo = Depends(rate_limit),
) -> HistoryResponse:
    """Return registration events, archive snapshots and certificate history."""
    if not get_settings().FEATURE_HISTORY_ENABLED:
        raise HTTPException(status_code=503, detail=UNAVAILABLE)
    normalized = normalize_domain(domain)
    if not normalized or not DOMAIN_RE.match(normalized):
        raise HTTPException(status_code=422, detail="اسم نطاق غير صالح.")
    data, cached = await asyncio.to_thread(get_history, normalized)
    return HistoryResponse(**data, cached=cached)


__all__ = ["router"]
