"""Heuristic estimated resale value for a checked domain."""

from __future__ import annotations

from typing import Any

TLD_MULTIPLIER: dict[str, float] = {
    "com": 1.60,
    "ai": 1.45,
    "io": 1.35,
    "co": 1.15,
    "org": 1.05,
    "net": 1.05,
    "dev": 1.10,
    "app": 1.10,
}

STATUS_MULTIPLIER: dict[str, float] = {
    "Available": 1.20,
    "For Sale": 1.30,
    "Parked": 1.10,
    "Developed": 1.35,
    "Expired": 1.25,
    "Unknown": 0.90,
    "Invalid": 0.0,
}

HIGH_CONFIDENCE_STATUSES = {"Available", "For Sale", "Parked", "Developed", "Expired"}


def _round50(value: float) -> int:
    """Round to the nearest 50 dollars."""
    return int(round(value / 50.0) * 50)


def estimate_value(domain_result: dict[str, Any]) -> tuple[str, str]:
    """Return ``("$1,200 - $2,500", "high")``-style estimate for a result.

    The formula blends the flip score with TLD desirability, label length,
    availability status and how many other TLDs use the same brand.
    """
    domain = str(domain_result.get("domain") or "").strip().lower()
    status = str(domain_result.get("status") or "Unknown")
    tld = domain.rsplit(".", 1)[-1] if "." in domain else ""
    sld = domain.split(".", 1)[0]
    try:
        score = int(domain_result.get("flip_score") or 0)
    except (TypeError, ValueError):
        score = 0
    score = max(0, min(99, score))

    tlds_taken = domain_result.get("tlds_taken") or []
    if not isinstance(tlds_taken, (list, tuple, set)):
        tlds_taken = []

    base = 25 + score * 20
    base *= TLD_MULTIPLIER.get(tld, 0.80)

    length = len(sld)
    if length <= 5:
        base *= 1.30
    elif length <= 8:
        base *= 1.15
    elif length <= 12:
        base *= 1.00
    else:
        base *= 0.85

    if "-" in sld:
        base *= 0.85
    if any(character.isdigit() for character in sld):
        base *= 0.90

    base *= STATUS_MULTIPLIER.get(status, 0.90)
    base += min(5, len(tlds_taken)) * 120

    if status == "Invalid" or not domain:
        low = high = 0
    else:
        low = _round50(max(50, base * 0.75))
        high = _round50(max(low + 50, base * 1.65))

    # Confidence: strong signal when score, TLD and status all look meaningful.
    if status in {"Invalid", "Unknown"} or score < 35 or not domain:
        confidence = "low"
    elif (
        score >= 78
        and tld in {"com", "ai", "io"}
        and status in HIGH_CONFIDENCE_STATUSES
    ):
        confidence = "high"
    else:
        confidence = "medium"

    return f"${low:,} - ${high:,}", confidence


__all__ = ["estimate_value"]
