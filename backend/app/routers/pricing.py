"""TLD pricing and layered availability endpoints."""

from __future__ import annotations

import asyncio

from fastapi import APIRouter, Depends, HTTPException, Query

from ..config import get_settings
from ..schemas import AvailabilityResponse, PricingResponse
from ..services.domain_scout import DOMAIN_RE, normalize_domain
from ..services.pricing import get_pricing
from ..services.rate_limit import RateInfo, rate_limit
from ..services.registrar import check_availability
from ..services.net import SourceError

router = APIRouter(prefix=get_settings().API_V1_PREFIX, tags=["pricing"])

UNAVAILABLE = (
    "ميزة الأسعار/التوفر غير مهيأة على هذا الخادم (FEATURE_PRICING_ENABLED)."
)


@router.get("/pricing", response_model=PricingResponse)
async def pricing(
    tlds: str = Query(default="", max_length=800, description="Comma separated TLDs or 'all'"),
    rate: RateInfo = Depends(rate_limit),
) -> PricingResponse:
    """Return registrar prices for popular TLDs, or the requested subset."""
    if not get_settings().FEATURE_PRICING_ENABLED:
        raise HTTPException(status_code=503, detail=UNAVAILABLE)
    requested = [part for part in (tlds or "").replace(" ", "").split(",") if part]
    try:
        data, cached = await asyncio.to_thread(get_pricing, requested or None)
        return PricingResponse(**data, cached=cached)
    except SourceError as exc:
        raise HTTPException(status_code=502, detail=f"تعذّر جلب الأسعار: {exc}") from exc
    except Exception as exc:  # TEMP DEBUG
        raise HTTPException(
            status_code=502,
            detail=f"DEBUG {type(exc).__name__}: {exc}"[:400],
        ) from exc


@router.get("/availability", response_model=AvailabilityResponse)
async def availability(
    domain: str = Query(..., min_length=3, max_length=253),
    rate: RateInfo = Depends(rate_limit),
) -> AvailabilityResponse:
    """Report RDAP evidence and, when configured, a registrar confirmation."""
    if not get_settings().FEATURE_PRICING_ENABLED:
        raise HTTPException(status_code=503, detail=UNAVAILABLE)
    normalized = normalize_domain(domain)
    if not normalized or not DOMAIN_RE.match(normalized):
        raise HTTPException(status_code=422, detail="اسم نطاق غير صالح.")
    data, cached = await asyncio.to_thread(check_availability, normalized)
    return AvailabilityResponse(**data, cached=cached)


__all__ = ["router"]
