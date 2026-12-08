"""Expired / closeout and aftermarket listings via the Porkbun API.

Requires read-only Porkbun credentials; the layer is off until they exist.
Prices are shown exactly as reported by the source (``priceDisplay`` when
present) and are never estimated. A failing source is labelled and does not
hide the other one.
"""

from __future__ import annotations

import urllib.parse
from typing import Any

from ..config import get_settings
from .cache import cache
from .net import SourceError, http_json, utc_now

CLOSEOUT_URL = "https://api.porkbun.com/api/json/v3/closeout/search"
AFTERMARKET_URL = "https://api.porkbun.com/api/json/v3/aftermarket/search"

EXPIRED_NOTICE = (
    "القوائم والأسعار تأتي مباشرة من Porkbun (closeout / aftermarket) وقد تُسحب في أي لحظة. "
    "السعر النهائي والرسوم تُعرض في صفحة الدفع. لا نضمن بقاء أي قائمة."
)

MAX_LIMIT = 50


def expired_configured() -> bool:
    settings = get_settings()
    return bool(settings.FEATURE_EXPIRED_ENABLED and settings.porkbun_configured())


def _headers() -> dict[str, str]:
    settings = get_settings()
    return {
        "X-API-Key": settings.PORKBUN_API_KEY.strip(),
        "X-Secret-API-Key": settings.PORKBUN_SECRET_API_KEY.strip(),
    }


def _url(base: str, params: dict[str, Any]) -> str:
    cleaned = {key: str(value) for key, value in params.items() if str(value or "") != ""}
    return f"{base}?{urllib.parse.urlencode(cleaned)}" if cleaned else base


def _text(item: dict[str, Any], *names: str) -> str:
    for name in names:
        value = item.get(name)
        if value not in (None, "", [], {}):
            return str(value).strip()
    return ""


def _money(value: Any) -> str:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return ""
    if number <= 0:
        return ""
    return f"${number:,.2f}"


def _search_url(domain: str) -> str:
    return f"https://porkbun.com/checkout/search?q={urllib.parse.quote(domain, safe='')}"


def normalize_closeout(payload: Any) -> list[dict[str, Any]]:
    if not isinstance(payload, dict) or payload.get("status") != "SUCCESS":
        message = payload.get("message") if isinstance(payload, dict) else ""
        raise SourceError(str(message or "Porkbun closeout returned an unexpected body"))
    rows = payload.get("closeouts")
    if not isinstance(rows, list):
        raise SourceError("Porkbun closeout response has no closeouts list")
    items: list[dict[str, Any]] = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        domain = _text(row, "domain").lower()
        if not domain:
            continue
        price = row.get("price")
        items.append(
            {
                "domain": domain,
                "tld": _text(row, "tld"),
                "kind": "closeout",
                "source": "Porkbun closeout",
                "price": _money(price) or _money(row.get("totalPrice")),
                "price_note": "السعر كما ورد من Porkbun بالدولار.",
                "registration_date": _text(row, "registrationDate"),
                "end_time": _text(row, "endTime"),
                "age": _text(row, "age"),
                "name_length": _text(row, "nameLength"),
                "appraisal": _money(row.get("estibotAppraisal")),
                "monthly_visitors": _text(row, "monthlyVisitors"),
                "inbound_links": _text(row, "inboundLinks"),
                "url": _search_url(domain),
            }
        )
    return items


def normalize_aftermarket(payload: Any) -> list[dict[str, Any]]:
    if not isinstance(payload, dict) or payload.get("status") != "SUCCESS":
        message = payload.get("message") if isinstance(payload, dict) else ""
        raise SourceError(str(message or "Porkbun aftermarket returned an unexpected body"))
    rows = payload.get("listings")
    if not isinstance(rows, list):
        raise SourceError("Porkbun aftermarket response has no listings list")
    items: list[dict[str, Any]] = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        domain = _text(row, "domain").lower()
        if not domain:
            continue
        display = _text(row, "priceDisplay")
        items.append(
            {
                "domain": domain,
                "tld": _text(row, "tld"),
                "kind": "aftermarket",
                "source": f"Porkbun aftermarket ({_text(row, 'source') or 'marketplace'})",
                "price": display or _money(row.get("price")),
                "price_note": "السعر المعروض من السوق الثانوي.",
                "sale_type": _text(row, "saleType"),
                "fast_transfer": "yes" if row.get("fastTransfer") is True else "",
                "url": _text(row, "buyUrl") or _search_url(domain),
            }
        )
    return items


def _fetch(base: str, params: dict[str, Any], timeout: float) -> Any:
    settings = get_settings()
    status, payload = http_json(
        _url(base, params),
        method="GET",
        headers=_headers(),
        timeout=timeout,
    )
    if status in (401, 403):
        raise SourceError("رفض Porkbun المفاتيح (HTTP %d)." % status, status)
    if status != 200:
        raise SourceError(f"Porkbun أعاد HTTP {status}.", status)
    if not isinstance(payload, dict):
        raise SourceError("Porkbun returned a non-object body")
    return payload


def search_expired(query: str, limit: int = 20, source: str = "both") -> tuple[dict[str, Any], bool]:
    """Search closeout and/or aftermarket listings for *query*."""
    if not expired_configured():
        raise SourceError("طبقة النطاقات المنتهية غير مهيأة على الخادم.")
    source = source if source in {"both", "closeout", "aftermarket"} else "both"
    limit = max(1, min(MAX_LIMIT, int(limit or 20)))
    cache_key = f"expired:v2:{source}:{limit}:{query.lower()}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached, True

    settings = get_settings()
    timeout = max(3, int(settings.PORKBUN_TIMEOUT_SECONDS))
    fetched_at = utc_now()
    items: list[dict[str, Any]] = []
    sources: list[dict[str, str]] = []
    errors: list[str] = []

    def add_source(name: str, url: str, status: str, detail: str = "") -> None:
        sources.append(
            {
                "name": name,
                "url": url,
                "status": status,
                "fetched_at": fetched_at,
                "detail": detail[:300],
            }
        )

    if source in {"both", "closeout"}:
        params: dict[str, Any] = {"start": 0, "limit": limit}
        if query:
            params["query"] = query
        try:
            items.extend(normalize_closeout(_fetch(CLOSEOUT_URL, params, timeout)))
            add_source("Porkbun closeout", _url(CLOSEOUT_URL, params), "ok")
        except SourceError as exc:
            errors.append(f"closeout: {exc}")
            add_source("Porkbun closeout", _url(CLOSEOUT_URL, params), "error", str(exc))

    if source in {"both", "aftermarket"} and query:
        params = {"query": query}
        try:
            items.extend(normalize_aftermarket(_fetch(AFTERMARKET_URL, params, timeout)))
            add_source("Porkbun aftermarket", _url(AFTERMARKET_URL, params), "ok")
        except SourceError as exc:
            errors.append(f"aftermarket: {exc}")
            add_source("Porkbun aftermarket", _url(AFTERMARKET_URL, params), "error", str(exc))

    if errors and len(errors) == len(sources):
        raise SourceError(errors[0].split(": ", 1)[-1])

    result = {
        "query": query,
        "items": items[: MAX_LIMIT * 2],
        "count": len(items),
        "source_mode": source,
        "sources": sources,
        "partial": bool(errors),
        "errors": errors,
        "fetched_at": fetched_at,
        "notice": EXPIRED_NOTICE,
    }
    if not errors:
        cache.set(cache_key, result, 300)
    return result, False


__all__ = [
    "EXPIRED_NOTICE",
    "expired_configured",
    "normalize_aftermarket",
    "normalize_closeout",
    "search_expired",
]
