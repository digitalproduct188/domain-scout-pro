"""Small HTTP helpers shared by the optional research layers.

Every external source is optional: a failure is turned into a labelled
``SourceError`` (or a status code for RDAP probes) instead of breaking the
whole page. No client, key or raw credential is ever logged or returned.
"""

from __future__ import annotations

import json
import socket
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from typing import Any

USER_AGENT = (
    "DomainScoutPro/2.2 (+https://github.com/digitalproduct188/domain-scout-pro)"
)
MAX_RESPONSE_BYTES = 4_000_000


class SourceError(RuntimeError):
    """A single upstream source failed; callers decide how to degrade."""

    def __init__(self, message: str, status: int = 0) -> None:
        super().__init__(message)
        self.status = int(status or 0)


def utc_now() -> str:
    """Return the current UTC timestamp in the API's documented format."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def http_json(
    url: str,
    *,
    method: str = "GET",
    body: dict[str, Any] | None = None,
    headers: dict[str, str] | None = None,
    timeout: float = 12,
) -> tuple[int, Any]:
    """Fetch *url* and decode JSON.

    Returns ``(status, payload)`` for every HTTP response, including 4xx/5xx,
    so callers can treat ``404`` differently from a transport failure. Raises
    ``SourceError`` only when no HTTP response could be read at all.
    """
    data = None
    request_headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
    if headers:
        request_headers.update(headers)
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        request_headers.setdefault("Content-Type", "application/json")
    request = urllib.request.Request(url, data=data, headers=request_headers, method=method)

    try:
        with urllib.request.urlopen(request, timeout=max(1.0, float(timeout))) as response:
            raw = response.read(MAX_RESPONSE_BYTES)
            status = int(getattr(response, "status", 200) or 200)
    except urllib.error.HTTPError as exc:
        raw = exc.read(MAX_RESPONSE_BYTES) if exc.fp is not None else b""
        status = int(exc.code)
    except (urllib.error.URLError, socket.timeout, TimeoutError, OSError) as exc:
        reason = getattr(exc, "reason", None) or exc
        raise SourceError(f"network error: {reason}") from exc

    if not raw:
        return status, None
    try:
        return status, json.loads(raw.decode("utf-8", "replace"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        if 200 <= status < 300:
            raise SourceError("source returned a non-JSON body", status)
        return status, None


def quote(value: str) -> str:
    """URL-encode a path segment or query value."""
    return urllib.parse.quote(value, safe="")


__all__ = ["SourceError", "USER_AGENT", "http_json", "quote", "utc_now"]
