"""Map the raw ``domain_scout.check_domain`` output onto ``DomainResult``.

All original analysis fields are preserved; the API layer adds IDs, value
estimates, affiliate/trademark links, a sales pitch and a timestamp.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from ..config import get_settings
from .domain_scout import build_outbound_pitch, normalize_domain
from .value import estimate_value


def _utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def enrich_result(raw: dict[str, Any] | None) -> dict[str, Any]:
    """Return a complete ``DomainResult``-shaped dict from a raw check result."""
    source: dict[str, Any] = dict(raw or {})
    domain = normalize_domain(str(source.get("domain") or ""))
    settings = get_settings()

    subject, body = build_outbound_pitch(domain)
    estimated_value, confidence = estimate_value(source)
    tlds_taken = source.get("tlds_taken")
    if not isinstance(tlds_taken, (list, tuple, set)):
        tlds_taken = []

    def as_text(value: Any) -> str:
        return "" if value is None else str(value)

    return {
        "id": uuid.uuid4().hex[:8],
        "domain": domain,
        # --- original domain_scout fields ---
        "status": as_text(source.get("status")) or "Unknown",
        "note": as_text(source.get("note")),
        "http_code": as_text(source.get("http_code")),
        "title": as_text(source.get("title")),
        "registrar": as_text(source.get("registrar")),
        "created": as_text(source.get("created")),
        "expires": as_text(source.get("expires")),
        "days_left": as_text(source.get("days_left")),
        "redirect_to": as_text(source.get("redirect_to")),
        "emails": as_text(source.get("emails")),
        "tlds_taken": [str(item) for item in tlds_taken],
        "flip_score": int(source.get("flip_score") or 0),
        "flip_tier": as_text(source.get("flip_tier")),
        "register_url": settings.register_url(domain),
        "market_url": settings.market_url(domain),
        # --- API-only enrichments ---
        "estimated_value": estimated_value,
        "confidence": confidence,
        "trademark_url": settings.trademark_url(domain),
        "pitch": {"subject": subject, "body": body},
        "checked_at": _utc_now(),
    }


__all__ = ["enrich_result"]
