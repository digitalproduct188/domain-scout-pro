"""Pydantic v2 request/response models matching ``docs/API_CONTRACT.md``."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator


class APIModel(BaseModel):
    """Base model that allows extra input fields from older/mobile clients."""

    model_config = ConfigDict(extra="ignore", populate_by_name=True)


# --------------------------------------------------------------------------- #
# Shared domain objects
# --------------------------------------------------------------------------- #
class CheckOptions(APIModel):
    timeout: int = Field(default=8, ge=1, le=60)
    do_tlds: bool = True


class Pitch(APIModel):
    subject: str = ""
    body: str = ""


class DomainResult(APIModel):
    """Canonical object returned by check/bulk/watchlist endpoints."""

    id: str = ""
    domain: str = ""
    status: str = "Unknown"
    note: str = ""
    http_code: str = ""
    title: str = ""
    registrar: str = ""
    created: str = ""
    expires: str = ""
    days_left: str = ""
    redirect_to: str = ""
    emails: str = ""
    tlds_taken: list[str] = Field(default_factory=list)
    flip_score: int = 0
    flip_tier: str = ""
    estimated_value: str = ""
    confidence: str = "low"
    register_url: str = ""
    market_url: str = ""
    trademark_url: str = ""
    pitch: Pitch = Field(default_factory=Pitch)
    checked_at: str = ""

    @field_validator("pitch", mode="before")
    @classmethod
    def _coerce_pitch(cls, value: Any) -> Any:
        if isinstance(value, str):
            return {"subject": value, "body": ""}
        return value


class Summary(APIModel):
    total: int = 0
    available: int = 0
    for_sale: int = 0
    parked: int = 0
    developed: int = 0
    expired: int = 0
    avg_score: int = 0


class Suggestion(APIModel):
    domain: str
    score: int = 0
    tier: str = "Low Demand"
    available: bool | None = None


# --------------------------------------------------------------------------- #
# Requests
# --------------------------------------------------------------------------- #
class CheckRequest(APIModel):
    # ``validate_default`` makes a *missing* field behave like an empty one:
    # without it ``{}`` skipped ``min_length`` and produced an "Invalid" result.
    model_config = ConfigDict(
        extra="ignore", populate_by_name=True, validate_default=True
    )

    domain: str = Field(default="", min_length=1, max_length=253)
    options: CheckOptions = Field(default_factory=CheckOptions)


class BulkRequest(APIModel):
    domains: list[str] = Field(default_factory=list, max_length=200)
    options: CheckOptions = Field(default_factory=CheckOptions)


class ExtractRequest(APIModel):
    # Cap the pasted text so a single request cannot exhaust memory/CPU.
    text: str = Field(default="", max_length=200_000)


class ExportRequest(APIModel):
    """Export either previously checked results or fresh domains to CSV."""

    domains: list[str] = Field(default_factory=list, max_length=200)
    results: list[DomainResult] = Field(default_factory=list, max_length=2000)
    options: CheckOptions = Field(default_factory=CheckOptions)


class SuggestRequest(APIModel):
    keywords: list[str] = Field(default_factory=list, max_length=30)
    tlds: list[str] = Field(default_factory=lambda: ["com", "io", "ai"])
    count: int = Field(default=20, ge=1, le=500)
    style: str = "brandable"

    @field_validator("style", mode="before")
    @classmethod
    def _normalize_style(cls, value: Any) -> str:
        style = str(value or "brandable").strip().lower()
        return style if style in {"brandable", "short", "keyword", "premium"} else "brandable"


class FeedbackRequest(APIModel):
    model_config = ConfigDict(
        extra="ignore", populate_by_name=True, validate_default=True
    )

    message: str = Field(default="", min_length=1, max_length=4000)
    email: str = Field(default="", max_length=254)


class WatchlistRequest(APIModel):
    model_config = ConfigDict(
        extra="ignore", populate_by_name=True, validate_default=True
    )

    domain: str = Field(default="", min_length=1, max_length=253)


class SubscribeRequest(APIModel):
    provider: str = "stripe"
    plan: str = "pro"

    @field_validator("provider", mode="before")
    @classmethod
    def _normalize_provider(cls, value: Any) -> str:
        provider = str(value or "stripe").strip().lower()
        return provider if provider in {"stripe", "play_billing"} else "stripe"


# --------------------------------------------------------------------------- #
# Responses
# --------------------------------------------------------------------------- #
class BulkResponse(APIModel):
    results: list[DomainResult] = Field(default_factory=list)
    summary: Summary = Field(default_factory=Summary)
    # Transparency about what happened to the submitted list. Defaults keep
    # older clients working; new clients can show the counts to the user.
    duplicates_removed: int = 0
    invalid_domains: list[str] = Field(default_factory=list)


class ExtractResponse(APIModel):
    domains: list[str] = Field(default_factory=list)
    emails: list[str] = Field(default_factory=list)
    count: int = 0


class SuggestResponse(APIModel):
    suggestions: list[Suggestion] = Field(default_factory=list)
    count: int = 0


class TrendingTld(APIModel):
    tld: str
    score: int


class TrendingKeyword(APIModel):
    keyword: str
    score: int


class TrendsResponse(APIModel):
    trending_tlds: list[TrendingTld] = Field(default_factory=list)
    trending_keywords: list[TrendingKeyword] = Field(default_factory=list)
    updated_at: str = ""


class TldStat(APIModel):
    tld: str
    count: int


class StatsResponse(APIModel):
    total_checks: int = 0
    available_found: int = 0
    avg_flip_score: int = 0
    top_tlds: list[TldStat] = Field(default_factory=list)


class MeResponse(APIModel):
    tier: str = "free"
    daily_quota: int = 0
    used_today: int = 0
    api_key_required: bool = False


class SubscribeResponse(APIModel):
    checkout_url: str = ""
    provider: str = "stripe"


class OkResponse(APIModel):
    ok: bool = True


class WatchlistResponse(APIModel):
    items: list[DomainResult] = Field(default_factory=list)


class WatchlistAddResponse(APIModel):
    ok: bool = True
    item: DomainResult = Field(default_factory=DomainResult)


class HealthResponse(APIModel):
    status: str = "ok"
    version: str = "2.1.0"
    timestamp: str = ""


class InfoResponse(APIModel):
    name: str = ""
    version: str = ""
    status: str = "ok"
    docs: str = "/docs"
    health: str = "/api/v1/health"


__all__ = [name for name in dir() if name[:1].isupper()]
