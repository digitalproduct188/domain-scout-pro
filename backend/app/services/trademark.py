"""USPTO trademark lookup (optional, key required).

The official Open Data Portal key is free but must be created by the
operator. Until ``USPTO_API_KEY`` exists this layer stays off and reports
"not configured" — it never fabricates a hit list. The public USPTO search
link is always available and needs no key.

The response shape of the federal API is normalised defensively: if it does
not contain a recognisable list, the layer reports a labelled source error
instead of an empty "no trademarks" claim.
"""

from __future__ import annotations

import urllib.parse
from typing import Any

from ..config import get_settings
from .cache import cache
from .net import SourceError, http_json, utc_now

USPTO_SEARCH_URL = "https://tmsearch.uspto.gov/search/search-information"

TRADEMARK_NOTICE = (
    "بحث أمريكي فقط (USPTO) وليس استشارة قانونية، ولا يغطي EUIPO أو غيرها. "
    "الغياب هنا لا يعني أن الاسم خالٍ من العلامات؛ راجع محامي ملكية فكرية قبل التسجيل."
)

MAX_HITS = 25


def trademark_configured() -> bool:
    return bool(get_settings().FEATURE_TRADEMARK_ENABLED and get_settings().uspto_configured())


def search_url(query: str) -> str:
    """Public, key-less USPTO search landing page prefilled when possible."""
    if not query:
        return USPTO_SEARCH_URL
    return f"{USPTO_SEARCH_URL}?q={urllib.parse.quote(query, safe='')}"


def _first(item: dict[str, Any], *names: str) -> str:
    for name in names:
        value = item.get(name)
        if value not in (None, "", [], {}):
            return str(value).strip()
    return ""


def _as_int(value: Any, default: int = 0) -> int:
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def _hit_list(payload: Any) -> tuple[list[Any], int]:
    if isinstance(payload, list):
        return payload, len(payload)
    if not isinstance(payload, dict):
        raise SourceError("USPTO returned a non-object body")
    total = _as_int(payload.get("count") or payload.get("total") or payload.get("totalResults"))
    for key in ("results", "trademarks", "hits", "items", "data"):
        value = payload.get(key)
        if isinstance(value, list):
            return value, total or len(value)
        if isinstance(value, dict):
            for inner in ("results", "trademarks", "hits", "items"):
                rows = value.get(inner)
                if isinstance(rows, list):
                    return rows, total or len(rows)
    raise SourceError(
        "USPTO response shape was not recognised; refusing to report an empty result"
    )


def parse_trademark_payload(payload: Any) -> tuple[list[dict[str, str]], int]:
    """Map a federal API payload onto the small public hit model."""
    rows, total = _hit_list(payload)
    hits: list[dict[str, str]] = []
    for row in rows[:MAX_HITS]:
        if not isinstance(row, dict):
            continue
        hits.append(
            {
                "wordmark": _first(row, "wordmark", "markText", "mark", "searchText"),
                "serial_number": _first(row, "serialNumber", "serial_number", "serial"),
                "registration_number": _first(
                    row, "registrationNumber", "registration_number", "registration"
                ),
                "status": _first(row, "status", "statusDescription", "statusText"),
                "owner": _first(row, "owner", "ownerName", "applicantName"),
                "class_codes": _first(row, "classCodes", "classCode", "classes", "internationalClass"),
                "filing_date": _first(row, "filingDate", "filing_date", "filedDate"),
            }
        )
    return hits, total


def search_trademarks(query: str) -> tuple[dict[str, Any], bool]:
    """Search USPTO for *query*; caller must check ``trademark_configured``."""
    settings = get_settings()
    if not trademark_configured():
        raise SourceError("طبقة العلامات التجارية غير مهيأة على الخادم.")

    key = f"trademark:v2:{query.lower()}"
    cached = cache.get(key)
    if cached is not None:
        return cached, True

    base = settings.USPTO_API_URL.strip()
    separator = "&" if "?" in base else "?"
    url = f"{base}{separator}q={urllib.parse.quote(query, safe='')}"
    status, payload = http_json(
        url,
        headers={
            "X-API-Key": settings.USPTO_API_KEY.strip(),
            "Accept": "application/json",
        },
        timeout=max(3, int(settings.USPTO_TIMEOUT_SECONDS)),
    )
    if status in (401, 403):
        raise SourceError("رفض USPTO المفتاح أو الصلاحية (HTTP %d)." % status, status)
    if status != 200:
        raise SourceError(f"USPTO أعاد HTTP {status}.", status)

    hits, total = parse_trademark_payload(payload)
    result = {
        "query": query,
        "hits": hits,
        "count": len(hits),
        "total": total,
        "source": "USPTO Open Data Portal",
        "source_url": url,
        "search_url": search_url(query),
        "fetched_at": utc_now(),
        "notice": TRADEMARK_NOTICE,
        "partial": False,
    }
    cache.set(key, result, 3600)
    return result, False


__all__ = [
    "TRADEMARK_NOTICE",
    "USPTO_SEARCH_URL",
    "parse_trademark_payload",
    "search_trademarks",
    "search_url",
    "trademark_configured",
]
