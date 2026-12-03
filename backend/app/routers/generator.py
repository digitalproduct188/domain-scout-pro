"""Domain name generation and market trend endpoints."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from ..config import get_settings
from ..schemas import (
    SuggestRequest,
    SuggestResponse,
    Suggestion,
    TrendingKeyword,
    TrendingTld,
    TrendsResponse,
)
from ..services.generator import generate_suggestions
from ..services.rate_limit import RateInfo, rate_limit

router = APIRouter(prefix=get_settings().API_V1_PREFIX, tags=["generator"])

TRENDING_TLDS = (
    ("ai", 92),
    ("io", 88),
    ("com", 85),
    ("dev", 79),
    ("co", 76),
    ("app", 74),
    ("org", 69),
    ("net", 64),
)

TRENDING_KEYWORDS = (
    ("ai", 95),
    ("agent", 90),
    ("cloud", 86),
    ("crypto", 82),
    ("green", 79),
    ("saas", 77),
    ("lab", 74),
    ("hub", 71),
)


@router.post("/suggest", response_model=SuggestResponse)
async def suggest(
    payload: SuggestRequest,
    rate: RateInfo = Depends(rate_limit),
) -> SuggestResponse:
    """Generate unique, deterministic domain name ideas."""
    suggestions = generate_suggestions(
        keywords=payload.keywords,
        tlds=payload.tlds,
        count=payload.count,
        style=payload.style,
    )
    return SuggestResponse(
        suggestions=[Suggestion(**item) for item in suggestions],
        count=len(suggestions),
    )


@router.get("/trends", response_model=TrendsResponse)
async def trends() -> TrendsResponse:
    """Return a snapshot of TLD and keyword demand signals."""
    return TrendsResponse(
        trending_tlds=[TrendingTld(tld=tld, score=score) for tld, score in TRENDING_TLDS],
        trending_keywords=[
            TrendingKeyword(keyword=keyword, score=score)
            for keyword, score in TRENDING_KEYWORDS
        ],
        updated_at=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    )


__all__ = ["router"]
