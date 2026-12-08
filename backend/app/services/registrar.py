"""Availability evidence: RDAP first, then an optional registrar check.

Layers are explicit on purpose:

1. RDAP answers "is there a registration record?" — a 404 is *not* proof
   that a domain can be registered, only that no RDAP record was found.
2. Porkbun ``checkDomain`` (read-only key) can confirm availability at the
   registrar and return a live price.

Without the registrar layer the strongest honest verdict is
``likely_available`` with low confidence.
"""

from __future__ import annotations

from typing import Any

from ..config import get_settings
from .cache import cache
from .net import SourceError, http_json, quote, utc_now

RDAP_URL = "https://rdap.org/domain/{domain}"
PORKBUN_CHECK_URL = "https://api.porkbun.com/api/json/v3/domain/checkDomain/{domain}"

AVAILABILITY_DISCLAIMER = (
    "التوفر لحظة الفحص فقط. «غير مؤكد» يعني أن RDAP لم يجد سجلاً، "
    "وليس أن النطاق متاح للتسجيل. أكّد الحالة لدى المسجّل قبل الدفع."
)

VERDICT_EXPLANATIONS = {
    "registered": "يوجد سجل تسجيل فعلي (RDAP أو المسجّل).",
    "available_confirmed": "المسجّل أفاد بأن النطاق متاح للحجز الآن.",
    "likely_available": "RDAP لم يجد سجلاً، لكن لم يتأكد ذلك لدى المسجّل بعد.",
    "unknown": "لم نتمكن من الحصول على دليل كافٍ؛ الحالة غير معروفة.",
}


def porkbun_configured() -> bool:
    return get_settings().porkbun_configured()


def _porkbun_headers() -> dict[str, str]:
    settings = get_settings()
    return {
        "X-API-Key": settings.PORKBUN_API_KEY.strip(),
        "X-Secret-API-Key": settings.PORKBUN_SECRET_API_KEY.strip(),
    }


def rdap_probe(domain: str, timeout: float | None = None) -> dict[str, Any]:
    """Return ``{status: registered|not_found|error, detail}`` for *domain*."""
    settings = get_settings()
    seconds = timeout or max(3, int(settings.HISTORY_TIMEOUT_SECONDS))
    url = RDAP_URL.format(domain=quote(domain))
    try:
        status, payload = http_json(
            url,
            headers={"Accept": "application/rdap+json"},
            timeout=seconds,
        )
    except SourceError as exc:
        return {"status": "error", "detail": str(exc), "source_url": url}
    if status == 404:
        return {
            "status": "not_found",
            "detail": "لا يوجد سجل RDAP لهذا النطاق.",
            "source_url": url,
        }
    if status == 200 and isinstance(payload, dict):
        return {
            "status": "registered",
            "detail": "يوجد سجل تسجيل في RDAP.",
            "source_url": url,
        }
    return {
        "status": "error",
        "detail": f"RDAP أعاد HTTP {status}.",
        "source_url": url,
    }


def porkbun_check(domain: str, timeout: float | None = None) -> dict[str, Any]:
    """Ask Porkbun's read-only API about one domain; never guesses."""
    if not porkbun_configured():
        return {
            "checked": False,
            "configured": False,
            "available": None,
            "message": "طبقة المسجّل غير مهيأة (لا مفاتيح Porkbun).",
        }
    settings = get_settings()
    seconds = timeout or max(3, int(settings.PORKBUN_TIMEOUT_SECONDS))
    url = PORKBUN_CHECK_URL.format(domain=quote(domain))
    try:
        status, payload = http_json(
            url,
            method="POST",
            body={},
            headers=_porkbun_headers(),
            timeout=seconds,
        )
    except SourceError as exc:
        return {
            "checked": True,
            "configured": True,
            "available": None,
            "message": f"تعذّر الوصول إلى Porkbun: {exc}",
        }
    if status == 401 or status == 403:
        return {
            "checked": True,
            "configured": True,
            "available": None,
            "message": "رفض Porkbun المفاتيح (تحقق من صلاحية المفاتيح للقراءة فقط).",
        }
    if status != 200 or not isinstance(payload, dict) or payload.get("status") != "SUCCESS":
        message = ""
        if isinstance(payload, dict):
            message = str(payload.get("message") or "")
        return {
            "checked": True,
            "configured": True,
            "available": None,
            "message": message or f"Porkbun أعاد HTTP {status}.",
        }

    response = payload.get("response")
    if not isinstance(response, dict):
        return {
            "checked": True,
            "configured": True,
            "available": None,
            "message": "استجابة Porkbun بلا تفاصيل نطاق.",
        }
    avail = str(response.get("avail") or "").strip().lower()
    available = True if avail == "yes" else False if avail == "no" else None
    return {
        "checked": True,
        "configured": True,
        "available": available,
        "status": avail or "unresolved",
        "price": str(response.get("price") or ""),
        "regular_price": str(response.get("regularPrice") or ""),
        "premium": str(response.get("premium") or ""),
        "first_year_promo": str(response.get("firstYearPromo") or ""),
        "type": str(response.get("type") or ""),
        "note": str(response.get("note") or ""),
        "message": "" if available is not None else "المسجّل لم يحسم الحالة (unresolved).",
    }


def check_availability(domain: str) -> tuple[dict[str, Any], bool]:
    """Combine RDAP + registrar evidence into one labelled verdict."""
    key = f"availability:v2:{domain}"
    cached = cache.get(key)
    if cached is not None:
        return cached, True

    rdap = rdap_probe(domain)
    registrar = porkbun_check(domain)

    verdict = "unknown"
    if registrar.get("available") is True:
        verdict = "available_confirmed"
    elif registrar.get("available") is False or rdap["status"] == "registered":
        verdict = "registered"
    elif rdap["status"] == "not_found":
        verdict = "likely_available"

    confidence = {
        "registered": "high",
        "available_confirmed": "high",
        "likely_available": "low",
        "unknown": "low",
    }[verdict]

    checked_at = utc_now()
    result = {
        "domain": domain,
        "verdict": verdict,
        "confidence": confidence,
        "explanation": VERDICT_EXPLANATIONS[verdict],
        "rdap": rdap,
        "registrar": registrar,
        "checked_at": checked_at,
        "sources": [
            {
                "name": "RDAP (rdap.org)",
                "url": rdap["source_url"],
                "status": "ok" if rdap["status"] != "error" else "error",
                "fetched_at": checked_at,
                "detail": rdap["detail"],
            },
            {
                "name": "Porkbun registrar check",
                "url": PORKBUN_CHECK_URL.format(domain=quote(domain)),
                "status": (
                    "skipped"
                    if not registrar.get("checked")
                    else "ok"
                    if registrar.get("available") is not None
                    else "error"
                ),
                "fetched_at": checked_at,
                "detail": registrar.get("message", ""),
            },
        ],
        "disclaimer": AVAILABILITY_DISCLAIMER,
    }
    cache.set(key, result, 60)
    return result, False


__all__ = [
    "AVAILABILITY_DISCLAIMER",
    "check_availability",
    "porkbun_check",
    "porkbun_configured",
    "rdap_probe",
]
