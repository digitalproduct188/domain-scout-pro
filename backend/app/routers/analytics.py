"""Statistics, account info, billing placeholder and feedback endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ..config import get_settings
from ..schemas import (
    FeedbackRequest,
    MeResponse,
    OkResponse,
    StatsResponse,
    SubscribeRequest,
    SubscribeResponse,
    TldStat,
)
from ..services.rate_limit import RateInfo, client_ip, peek_rate
from ..services.store import store as app_store

router = APIRouter(prefix=get_settings().API_V1_PREFIX, tags=["analytics"])


@router.get("/stats", response_model=StatsResponse)
async def stats() -> StatsResponse:
    """Return aggregate checking statistics collected by this process."""
    data = app_store.stats()
    return StatsResponse(
        total_checks=int(data["total_checks"]),
        available_found=int(data["available_found"]),
        avg_flip_score=int(data["avg_flip_score"]),
        top_tlds=[TldStat(**item) for item in data["top_tlds"]],
    )


@router.get("/me", response_model=MeResponse)
async def me(rate: RateInfo = Depends(peek_rate)) -> MeResponse:
    """Describe the caller's tier and remaining daily quota."""
    return MeResponse(
        tier=rate.tier,
        daily_quota=rate.daily_quota,
        used_today=rate.used_today,
        api_key_required=False,
    )


@router.post("/subscribe", response_model=SubscribeResponse)
async def subscribe(payload: SubscribeRequest | None = None) -> SubscribeResponse:
    """Return a checkout/billing URL (ready to be wired to a real provider)."""
    settings = get_settings()
    provider = payload.provider if payload else "stripe"
    checkout_url = (
        settings.STRIPE_CHECKOUT_URL
        if provider == "stripe"
        else settings.PLAY_BILLING_URL
    )
    return SubscribeResponse(checkout_url=checkout_url, provider=provider)


@router.post("/feedback", response_model=OkResponse)
async def feedback(payload: FeedbackRequest) -> OkResponse:
    """Store user feedback in memory."""
    app_store.add_feedback(payload.message, payload.email)
    return OkResponse(ok=True)


__all__ = ["router"]
