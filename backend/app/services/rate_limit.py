"""In-memory per-IP daily quota with an optional ``X-API-Key`` Pro tier.

The default free quota (100/day) is intentionally generous so the API works
out of the box; a 429 is only raised after the quota is genuinely exhausted.
"""

from __future__ import annotations

import threading
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

from fastapi import Header, HTTPException, Request

from ..config import get_settings


@dataclass(frozen=True)
class RateInfo:
    """Snapshot of a client's quota state."""

    ip: str
    tier: str
    api_key: str | None
    daily_quota: int
    used_today: int
    remaining: int
    allowed: bool


class RateLimiter:
    """Thread-safe counters keyed by IP + API key + UTC date."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._buckets: dict[tuple[str, str, str], int] = {}

    @staticmethod
    def _today() -> str:
        return datetime.now(timezone.utc).date().isoformat()

    def _key(self, ip: str, api_key: str | None) -> tuple[str, str, str]:
        return (ip or "unknown", (api_key or "").strip(), self._today())

    @staticmethod
    def _tier(api_key: str | None):
        settings = get_settings()
        key = (api_key or "").strip()
        # Only keys explicitly configured in PRO_API_KEYS unlock the Pro quota.
        if key and key in settings.pro_api_keys():
            return "pro", settings.PRO_DAILY_QUOTA
        return "free", settings.FREE_DAILY_QUOTA

    @staticmethod
    def _bucket_key(api_key: str | None, tier: str) -> str | None:
        """Use the API key as a quota namespace only when it is a valid Pro key.

        Otherwise an attacker could rotate made-up keys to get a fresh free
        bucket for every request.
        """
        key = (api_key or "").strip()
        return key if tier == "pro" and key else None

    def peek(self, ip: str, api_key: str | None = None) -> RateInfo:
        """Return quota state without consuming a request."""
        tier, quota = self._tier(api_key)
        effective = self._bucket_key(api_key, tier)
        with self._lock:
            used = self._buckets.get(self._key(ip, effective), 0)
        return RateInfo(
            ip=ip,
            tier=tier,
            api_key=effective,
            daily_quota=quota,
            used_today=used,
            remaining=max(0, quota - used),
            allowed=used < quota,
        )

    def consume(self, ip: str, api_key: str | None = None) -> RateInfo:
        """Consume one request unit and return the updated quota state."""
        tier, quota = self._tier(api_key)
        effective = self._bucket_key(api_key, tier)
        key = self._key(ip, effective)
        with self._lock:
            used = self._buckets.get(key, 0)
            # ``allowed`` is decided *before* incrementing, so a quota of N
            # really grants N requests (the N+1th is rejected).
            allowed = used < quota
            if allowed:
                used += 1
                self._buckets[key] = used
        return RateInfo(
            ip=ip,
            tier=tier,
            api_key=effective,
            daily_quota=quota,
            used_today=used,
            remaining=max(0, quota - used),
            allowed=allowed,
        )

    def reset(self) -> None:
        """Clear all counters — handy for tests."""
        with self._lock:
            self._buckets.clear()


limiter = RateLimiter()


def client_ip(request: Request) -> str:
    """Best-effort client IP, honoring the last ``X-Forwarded-For`` entry.

    Trusted proxies (Render, Cloudflare, nginx) *append* the real peer to the
    header, so the last entry is the only one a client cannot forge; taking the
    first one let anybody reset their quota by sending a made-up header.
    """
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        hops = [part.strip() for part in forwarded.split(",") if part.strip()]
        if hops:
            return hops[-1]
    return request.client.host if request.client else "unknown"


async def rate_limit(
    request: Request,
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
) -> RateInfo:
    """FastAPI dependency: enforce the daily quota for billable endpoints."""
    key = (x_api_key or "").strip() or None
    info = limiter.consume(client_ip(request), key)
    if not info.allowed:
        raise HTTPException(
            status_code=429,
            detail=(
                f"Daily quota exceeded ({info.daily_quota} requests/day on the "
                f"{info.tier} tier). Try again tomorrow or provide an X-API-Key "
                "to use the Pro quota."
            ),
            headers={"X-RateLimit-Remaining": str(info.remaining)},
        )
    return info


async def peek_rate(
    request: Request,
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
) -> RateInfo:
    """Non-consuming dependency used by informational endpoints such as /me."""
    return limiter.peek(client_ip(request), (x_api_key or "").strip() or None)


def rate_headers(info: RateInfo) -> dict[str, str]:
    """Optional response headers describing the remaining quota."""
    return {
        "X-RateLimit-Limit": str(info.daily_quota),
        "X-RateLimit-Remaining": str(info.remaining),
    }


__all__ = [
    "RateInfo",
    "RateLimiter",
    "limiter",
    "client_ip",
    "rate_limit",
    "peek_rate",
    "rate_headers",
]
