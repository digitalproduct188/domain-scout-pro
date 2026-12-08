"""USPTO trademark search endpoint (optional, API key required)."""

from __future__ import annotations

import asyncio

from fastapi import APIRouter, Depends, HTTPException, Query

from ..config import get_settings
from ..schemas import TrademarkResponse
from ..services.net import SourceError
from ..services.rate_limit import RateInfo, rate_limit
from ..services.trademark import search_trademarks, trademark_configured

router = APIRouter(prefix=get_settings().API_V1_PREFIX, tags=["trademark"])

UNAVAILABLE = (
    "فحص العلامات التجارية غير مهيأ على هذا الخادم: "
    "يتطلب FEATURE_TRADEMARK_ENABLED=true ومفتاح USPTO_API_KEY مجاني."
)


@router.get("/trademark", response_model=TrademarkResponse)
async def trademark(
    q: str = Query(..., min_length=2, max_length=100),
    rate: RateInfo = Depends(rate_limit),
) -> TrademarkResponse:
    """Search US federal trademarks; never guesses when the source is off."""
    if not trademark_configured():
        raise HTTPException(status_code=503, detail=UNAVAILABLE)
    query = q.strip()
    if not query:
        raise HTTPException(status_code=422, detail="أدخل اسماً للبحث.")
    try:
        data, cached = await asyncio.to_thread(search_trademarks, query)
    except SourceError as exc:
        raise HTTPException(status_code=502, detail=f"تعذّر إكمال بحث العلامات: {exc}") from exc
    return TrademarkResponse(**data, cached=cached)


__all__ = ["router"]
