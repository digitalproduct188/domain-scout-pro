"""TLD price list from Porkbun's public pricing endpoint (no key needed).

The endpoint returns 900+ TLDs in USD. Prices are cached for 24h and always
shown with their source and fetch time: they are registrar prices, not an
offer, and they change without notice.
"""

from __future__ import annotations

import re
from typing import Any

from ..config import get_settings
from .cache import cache
from .net import SourceError, http_json, utc_now

PRICING_URL = "https://api.porkbun.com/api/json/v3/pricing/get"
TLD_RE = re.compile(r"^[a-z0-9](?:[a-z0-9-]{0,62})$")

# Shown first on the pricing page; the full list is available with ?tlds=all.
POPULAR_TLDS = (
    "com", "net", "org", "io", "ai", "co", "app", "dev", "xyz", "online",
    "site", "store", "tech", "me", "info", "pro", "shop", "cloud", "blog", "art",
)
MAX_TLDS = 100

PRICING_DISCLAIMER = (
    "الأسعار من قائمة Porkbun العامة بالدولار الأمريكي، وتُحدَّث على الخادم كل 24 ساعة. "
    "قد تختلف عند الدفع (عروض السنة الأولى، الضرائب، علاوة النطاقات المميزة)."
)


def _clean_tld(raw: Any) -> str:
    return str(raw or "").strip().lower().lstrip(".")


def _price(value: Any) -> float | None:
    try:
        number = float(str(value).strip())
    except (TypeError, ValueError):
        return None
    return round(number, 2) if number >= 0 else None


def parse_pricing(payload: Any) -> dict[str, dict[str, Any]]:
    """Turn the Porkbun ``pricing`` object into ``{tld: {registration, ...}}``."""
    if not isinstance(payload, dict) or payload.get("status") != "SUCCESS":
        message = ""
        if isinstance(payload, dict):
            message = str(payload.get("message") or payload.get("status") or "")
        raise SourceError(message or "Porkbun pricing returned an unexpected body")
    raw_tlds = payload.get("pricing")
    if not isinstance(raw_tlds, dict) or not raw_tlds:
        raise SourceError("Porkbun pricing response has no pricing object")

    parsed: dict[str, dict[str, Any]] = {}
    for raw_tld, entry in raw_tlds.items():
        tld = _clean_tld(raw_tld)
        if not tld or not TLD_RE.match(tld) or not isinstance(entry, dict):
            continue
        registration = _price(entry.get("registration"))
        renewal = _price(entry.get("renewal"))
        transfer = _price(entry.get("transfer"))
        if registration is None and renewal is None and transfer is None:
            continue
        parsed[tld] = {
            "tld": tld,
            "registration": registration,
            "renewal": renewal,
            "transfer": transfer,
            "currency": "USD",
        }
    if not parsed:
        raise SourceError("Porkbun pricing response had no usable TLD prices")
    return parsed


def fetch_pricing() -> dict[str, dict[str, Any]]:
    """Fetch and parse the public pricing table."""
    settings = get_settings()
    status, payload = http_json(
        PRICING_URL,
        method="POST",
        body={},
        timeout=max(3, int(settings.PORKBUN_TIMEOUT_SECONDS)),
    )
    if status != 200:
        raise SourceError(f"Porkbun pricing returned HTTP {status}", status)
    return parse_pricing(payload)


def get_pricing(tlds: list[str] | None = None) -> tuple[dict[str, Any], bool]:
    """Return ``(pricing_response, cached)`` for the requested TLD subset."""
    settings = get_settings()
    key = "pricing:v2:porkbun"
    table = cache.get(key)
    cached = table is not None
    if table is None:
        table = fetch_pricing()
        cache.set(key, table, max(300, int(settings.PRICING_CACHE_SECONDS)))

    requested = [_clean_tld(item) for item in (tlds or []) if _clean_tld(item)]
    if requested and requested[0] in {"all", "*"}:
        selected = sorted(table)
    elif requested:
        selected = list(dict.fromkeys(item for item in requested if TLD_RE.match(item)))[:MAX_TLDS]
    else:
        selected = [item for item in POPULAR_TLDS if item in table]

    rows = [table[tld] for tld in selected if tld in table]
    missing = [tld for tld in selected if tld not in table]
    return (
        {
            "tlds": rows,
            "count": len(rows),
            "available_count": len(table),
            "missing": missing,
            "currency": "USD",
            "source": "Porkbun public pricing API",
            "source_url": PRICING_URL,
            "fetched_at": utc_now(),
            "cached": cached,
            "disclaimer": PRICING_DISCLAIMER,
        },
        cached,
    )


__all__ = [
    "POPULAR_TLDS",
    "PRICING_DISCLAIMER",
    "fetch_pricing",
    "get_pricing",
    "parse_pricing",
]
