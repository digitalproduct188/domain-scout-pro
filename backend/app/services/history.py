"""Domain history from free, key-less archives.

Three independent sources are used, each cached and each allowed to fail on
its own:

* RDAP   (rdap.org -> registry RDAP)  registration/expiry/status events
* Wayback CDX (web.archive.org)        first/last archived snapshot
* crt.sh                               first/last certificate seen

No source is treated as proof of availability. A missing RDAP record is
reported as ``not_found`` (unconfirmed), never as "available".
"""

from __future__ import annotations

import re
from typing import Any

from ..config import get_settings
from .cache import cache
from .net import SourceError, http_json, quote, utc_now

RDAP_URL = "https://rdap.org/domain/{domain}"
CDX_URL = (
    "https://web.archive.org/cdx/search/cdx"
    "?url={domain}&output=json&fl=timestamp,original,statuscode"
    "&filter=statuscode:200&limit={limit}"
)
CRT_URL = "https://crt.sh/?q={domain}&output=json"

SOURCE_RDAP = "RDAP (rdap.org)"
SOURCE_WAYBACK = "Wayback Machine CDX"
SOURCE_CRT = "crt.sh"

DATE_RE = re.compile(r"^(\d{4})-?(\d{2})-?(\d{2})")
MAX_CERT_ROWS = 20_000

HISTORY_DISCLAIMER = (
    "التواريخ مسجّلة كما وردت من الأرشيف العام وقد تكون ناقصة. "
    "غياب سجل في RDAP لا يعني أن النطاق متاح."
)


def _ts_to_date(value: Any) -> str:
    """Normalise a CDX timestamp or an ISO date to ``YYYY-MM-DD``."""
    text = str(value or "").strip()
    match = DATE_RE.match(text)
    if not match:
        return ""
    year, month, day = match.groups()
    if not (1 <= int(year) <= 9999 and 1 <= int(month) <= 12 and 1 <= int(day) <= 31):
        return ""
    return f"{year}-{month}-{day}"


def _source(name: str, url: str, status: str, fetched_at: str, detail: str = "") -> dict[str, str]:
    return {
        "name": name,
        "url": url,
        "status": status,
        "fetched_at": fetched_at,
        "detail": detail[:300],
    }


def _vcard_name(entity: dict[str, Any]) -> str:
    vcard = entity.get("vcardArray")
    if not isinstance(vcard, list) or len(vcard) < 2 or not isinstance(vcard[1], list):
        return ""
    for item in vcard[1]:
        if isinstance(item, list) and len(item) >= 4 and item[0] == "fn" and item[3]:
            return str(item[3]).strip()
    return ""


def _rdap_registrar(payload: dict[str, Any]) -> str:
    for entity in payload.get("entities") or []:
        if not isinstance(entity, dict):
            continue
        roles = {str(role).lower() for role in (entity.get("roles") or [])}
        if "registrar" in roles:
            name = _vcard_name(entity)
            if name:
                return name
    return ""


def fetch_rdap(domain: str, timeout: float) -> dict[str, Any]:
    """Return registration facts from RDAP; ``registered=False`` on 404."""
    url = RDAP_URL.format(domain=quote(domain))
    status, payload = http_json(
        url,
        headers={"Accept": "application/rdap+json"},
        timeout=timeout,
    )
    if status == 404:
        return {
            "registered": False,
            "registrar": "",
            "created": "",
            "expires": "",
            "updated": "",
            "statuses": [],
            "events": [],
            "state": "not_found",
        }
    if status != 200 or not isinstance(payload, dict):
        raise SourceError(f"RDAP returned HTTP {status}" if status else "RDAP returned no data", status)

    events: list[dict[str, str]] = []
    for event in payload.get("events") or []:
        if not isinstance(event, dict):
            continue
        action = str(event.get("eventAction") or "").strip()
        date = _ts_to_date(event.get("eventDate"))
        if action and date:
            events.append({"date": date, "action": action})
    events.sort(key=lambda item: item["date"])

    by_action = {item["action"].lower(): item["date"] for item in events}
    statuses = [str(item) for item in (payload.get("status") or []) if str(item).strip()]
    created = by_action.get("registration", "")
    expires = by_action.get("expiration", "")

    return {
        "registered": True,
        "registrar": _rdap_registrar(payload),
        "created": created,
        "expires": expires,
        "updated": by_action.get("last changed", ""),
        "statuses": statuses,
        "events": events,
        "state": "ok",
    }


def _cdx_timestamp(domain: str, limit: int, timeout: float) -> str:
    url = CDX_URL.format(domain=quote(domain), limit=limit)
    status, payload = http_json(url, timeout=timeout)
    if status != 200:
        raise SourceError(f"Wayback CDX returned HTTP {status}", status)
    if not isinstance(payload, list) or len(payload) < 2:
        return ""
    row = payload[1]
    if not isinstance(row, list) or not row:
        return ""
    return str(row[0])


def fetch_wayback(domain: str, timeout: float) -> dict[str, str]:
    """Return the first and last successful archived snapshot."""
    first = _cdx_timestamp(domain, 1, timeout)
    last = _cdx_timestamp(domain, -1, timeout)
    return {
        "first_snapshot": _ts_to_date(first),
        "last_snapshot": _ts_to_date(last),
        "state": "ok" if (first or last) else "empty",
    }


def fetch_certificates(domain: str, timeout: float) -> dict[str, Any]:
    """Return certificate count and first/last issuance date from crt.sh."""
    url = CRT_URL.format(domain=quote(domain))
    status, payload = http_json(url, timeout=timeout)
    if status != 200:
        raise SourceError(f"crt.sh returned HTTP {status}", status)
    if not isinstance(payload, list):
        raise SourceError("crt.sh returned an unexpected body", status)
    dates: list[str] = []
    for row in payload[:MAX_CERT_ROWS]:
        if not isinstance(row, dict):
            continue
        date = _ts_to_date(row.get("not_before"))
        if date:
            dates.append(date)
    if not dates:
        return {"count": 0, "first_seen": "", "last_seen": "", "state": "empty"}
    dates.sort()
    return {
        "count": len(payload),
        "first_seen": dates[0],
        "last_seen": dates[-1],
        "state": "ok",
    }


def build_history(domain: str) -> dict[str, Any]:
    """Combine the three archives into one clearly-labelled history report."""
    settings = get_settings()
    timeout = max(3, int(settings.HISTORY_TIMEOUT_SECONDS))
    fetched_at = utc_now()
    sources: list[dict[str, str]] = []
    errors: list[str] = []

    rdap: dict[str, Any] = {}
    try:
        rdap = fetch_rdap(domain, timeout)
        sources.append(
            _source(
                SOURCE_RDAP,
                RDAP_URL.format(domain=quote(domain)),
                "ok" if rdap.get("registered") else "empty",
                fetched_at,
                "" if rdap.get("registered") else "لا يوجد سجل RDAP لهذا النطاق (غير مؤكد).",
            )
        )
    except SourceError as exc:
        errors.append(f"RDAP: {exc}")
        sources.append(
            _source(SOURCE_RDAP, RDAP_URL.format(domain=quote(domain)), "error", fetched_at, str(exc))
        )

    wayback: dict[str, str] = {}
    try:
        wayback = fetch_wayback(domain, timeout)
        sources.append(
            _source(
                SOURCE_WAYBACK,
                CDX_URL.format(domain=quote(domain), limit="-1"),
                "ok" if wayback.get("first_snapshot") else "empty",
                fetched_at,
            )
        )
    except SourceError as exc:
        errors.append(f"Wayback: {exc}")
        sources.append(
            _source(
                SOURCE_WAYBACK,
                CDX_URL.format(domain=quote(domain), limit="-1"),
                "error",
                fetched_at,
                str(exc),
            )
        )

    certs: dict[str, Any] = {}
    try:
        certs = fetch_certificates(domain, timeout)
        sources.append(
            _source(
                SOURCE_CRT,
                CRT_URL.format(domain=quote(domain)),
                "ok" if certs.get("count") else "empty",
                fetched_at,
            )
        )
    except SourceError as exc:
        errors.append(f"crt.sh: {exc}")
        sources.append(
            _source(
                SOURCE_CRT,
                CRT_URL.format(domain=quote(domain)),
                "error",
                fetched_at,
                str(exc),
            )
        )

    found = bool(
        rdap.get("registered")
        or wayback.get("first_snapshot")
        or certs.get("count")
    )
    return {
        "domain": domain,
        "found": found,
        "registrar": rdap.get("registrar", ""),
        "created": rdap.get("created", ""),
        "expires": rdap.get("expires", ""),
        "updated": rdap.get("updated", ""),
        "statuses": rdap.get("statuses", []),
        "events": rdap.get("events", []),
        "archive": {
            "first_snapshot": wayback.get("first_snapshot", ""),
            "last_snapshot": wayback.get("last_snapshot", ""),
            "source": SOURCE_WAYBACK,
        },
        "certificates": {
            "count": int(certs.get("count") or 0),
            "first_seen": certs.get("first_seen", ""),
            "last_seen": certs.get("last_seen", ""),
            "source": SOURCE_CRT,
            "scope": "يشمل الشهادات المسجّلة للنطاق ونطاقاته الفرعية.",
        },
        "sources": sources,
        "partial": bool(errors),
        "errors": errors,
        "checked_at": fetched_at,
        "disclaimer": HISTORY_DISCLAIMER,
    }


def get_history(domain: str) -> tuple[dict[str, Any], bool]:
    """Return ``(history, cached)``; successful reports are cached for 6h."""
    settings = get_settings()
    key = f"history:v2:{domain}"
    cached = cache.get(key)
    if cached is not None:
        return cached, True
    result = build_history(domain)
    # Cache complete reports only: a partial page should be retried sooner.
    if not result.get("partial"):
        cache.set(key, result, max(60, int(settings.HISTORY_CACHE_SECONDS)))
    return result, False


__all__ = [
    "HISTORY_DISCLAIMER",
    "build_history",
    "fetch_certificates",
    "fetch_rdap",
    "fetch_wayback",
    "get_history",
]
