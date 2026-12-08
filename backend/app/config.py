"""Application configuration loaded from environment variables / ``.env``.

All settings have sensible defaults so the server works out of the box with
``uvicorn app.main:app --host 0.0.0.0 --port 8000``.
"""

from __future__ import annotations

import json
from functools import lru_cache
from urllib.parse import quote

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Defaults mirror the affiliate URLs used by the original domain_scout script.
DEFAULT_REGISTER_URL = (
    "https://www.namecheap.com/domains/registration/results/?domain={domain}"
)
DEFAULT_MARKET_URL = "https://sedo.com/search/?keyword={domain}"
DEFAULT_TRADEMARK_URL = "https://tmsearch.uspto.gov/search/search-information"


class Settings(BaseSettings):
    """Typed environment settings."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    APP_NAME: str = "DomainScout Pro"
    VERSION: str = "2.2.0"
    API_V1_PREFIX: str = "/api/v1"

    # "*" (or an empty value) keeps CORS fully open for the public website.
    # Kept as a plain string: pydantic-settings JSON-decodes ``list[str]`` env
    # vars *before* validators run, and ``ALLOWED_ORIGINS=*`` is not valid JSON
    # (it crashed the container on Render with a SettingsError).
    ALLOWED_ORIGINS: str = "*"

    AFFILIATE_REGISTER_URL: str = DEFAULT_REGISTER_URL
    AFFILIATE_MARKET_URL: str = DEFAULT_MARKET_URL
    AFFILIATE_TAG: str = ""

    # Reserved for a future distributed cache; in-memory cache is used by default.
    REDIS_URL: str | None = None

    FREE_DAILY_QUOTA: int = 100
    PRO_DAILY_QUOTA: int = 1000
    CACHE_TTL_SECONDS: int = 3600
    DEBUG: bool = False

    # Comma separated list (or JSON array) of valid Pro API keys.
    # Empty by default: an arbitrary X-API-Key must never unlock the Pro quota.
    PRO_API_KEYS: str = ""

    # Billing: leave empty until a real Stripe / Play Billing product exists so
    # the clients can show a "coming soon" message instead of a broken link.
    STRIPE_CHECKOUT_URL: str = ""
    PLAY_BILLING_URL: str = (
        "https://play.google.com/store/apps/details?id=com.domainscoutpro"
    )

    # ------------------------------------------------------------------ #
    # Optional research layers (feature flags)
    #
    # History and pricing use only public, key-less sources (RDAP,
    # Wayback CDX, crt.sh, Porkbun pricing) so they are enabled by
    # default. The two layers that need an account stay off until the
    # matching secret exists; a missing flag never turns into a claim.
    # ------------------------------------------------------------------ #
    FEATURE_HISTORY_ENABLED: bool = True
    FEATURE_PRICING_ENABLED: bool = True
    FEATURE_TRADEMARK_ENABLED: bool = False
    FEATURE_EXPIRED_ENABLED: bool = False

    HISTORY_TIMEOUT_SECONDS: int = 12
    HISTORY_CACHE_SECONDS: int = 21600
    PRICING_CACHE_SECONDS: int = 86400
    PORKBUN_TIMEOUT_SECONDS: int = 12
    USPTO_TIMEOUT_SECONDS: int = 15

    # Read-only Porkbun keys. Never sent to the browser and never echoed
    # back: the server is the only place that talks to the registrar.
    PORKBUN_API_KEY: str = ""
    PORKBUN_SECRET_API_KEY: str = ""

    # USPTO Open Data Portal key (free): https://data.uspto.gov/apikey
    # The endpoint is configurable because USPTO ships API revisions; it
    # has NOT been exercised without a key, so the layer is off by default.
    USPTO_API_KEY: str = ""
    USPTO_API_URL: str = "https://api.uspto.gov/api/v1/trademark/search"

    @field_validator("FREE_DAILY_QUOTA", "PRO_DAILY_QUOTA", "CACHE_TTL_SECONDS")
    @classmethod
    def _non_negative(cls, value: object) -> int:
        return max(0, int(value or 0))

    def cors_origins(self) -> list[str]:
        """Return origins for Starlette's CORS middleware.

        Accepts ``*``, a comma separated list, or a JSON array (the last two are
        equivalent), and always returns a non-empty list.
        """
        raw = (self.ALLOWED_ORIGINS or "").strip()
        if not raw or raw == "*":
            return ["*"]
        if raw.startswith("["):
            try:
                parsed = json.loads(raw)
            except json.JSONDecodeError:
                parsed = None
            if isinstance(parsed, list):
                cleaned = [str(item).strip() for item in parsed if str(item).strip()]
                if cleaned:
                    return cleaned
        parts = [part.strip() for part in raw.split(",") if part.strip()]
        return parts or ["*"]

    def pro_api_keys(self) -> set[str]:
        """Return the configured set of valid Pro API keys."""
        raw = (self.PRO_API_KEYS or "").strip()
        if not raw:
            return set()
        if raw.startswith("["):
            try:
                parsed = json.loads(raw)
            except json.JSONDecodeError:
                parsed = None
            if isinstance(parsed, list):
                return {str(item).strip() for item in parsed if str(item).strip()}
        return {part.strip() for part in raw.split(",") if part.strip()}

    def porkbun_configured(self) -> bool:
        """True only when both read-only registrar credentials are present."""
        return bool(
            (self.PORKBUN_API_KEY or "").strip()
            and (self.PORKBUN_SECRET_API_KEY or "").strip()
        )

    def uspto_configured(self) -> bool:
        """True only when an USPTO API key and an endpoint are configured."""
        return bool((self.USPTO_API_KEY or "").strip() and (self.USPTO_API_URL or "").strip())

    def affiliate_url(self, template: str, domain: str) -> str:
        """Format an affiliate template for *domain* and append the tracking tag."""
        try:
            url = template.format(domain=quote(domain, safe=""))
        except (KeyError, IndexError, ValueError):
            url = template
        tag = (self.AFFILIATE_TAG or "").strip()
        # Placeholder values from the examples must never leak into real links.
        if not tag or tag.upper() in {"YOURTAG", "YOUR_TAG", "CHANGEME"} or "aff=" in url.lower():
            return url
        separator = "&" if "?" in url else "?"
        return f"{url}{separator}aff={quote(tag, safe='')}"

    def register_url(self, domain: str) -> str:
        return self.affiliate_url(self.AFFILIATE_REGISTER_URL, domain)

    def market_url(self, domain: str) -> str:
        return self.affiliate_url(self.AFFILIATE_MARKET_URL, domain)

    def trademark_url(self, domain: str) -> str:
        """USPTO trademark search pre-filled with the domain's brand name."""
        brand = domain.split(".")[0] if "." in domain else domain
        return f"{DEFAULT_TRADEMARK_URL}?q={quote(brand, safe='')}"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the cached settings instance."""
    return Settings()


settings = get_settings()

__all__ = ["Settings", "get_settings", "settings"]
