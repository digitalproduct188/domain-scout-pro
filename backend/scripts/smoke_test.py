"""Smoke test for the FastAPI app — runs in CI without network access.

Guards the settings parsing that broke the Render deploy: ``ALLOWED_ORIGINS``
is set to the exact value used in ``render.yaml`` (``*``), because
pydantic-settings JSON-decodes complex fields before validators run.

Usage: ``python scripts/smoke_test.py`` from ``backend/``.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

# Same value Render injects; must not raise a SettingsError.
os.environ["ALLOWED_ORIGINS"] = "*"
os.environ.setdefault("FREE_DAILY_QUOTA", "100")
os.environ["PRO_API_KEYS"] = "smoke-pro-key"
os.environ["STRIPE_CHECKOUT_URL"] = ""

from fastapi.testclient import TestClient  # noqa: E402

from app.config import get_settings  # noqa: E402
from app.main import app  # noqa: E402
from app.services.store import Store  # noqa: E402

settings = get_settings()
assert settings.cors_origins() == ["*"], settings.cors_origins()

client = TestClient(app)

health = client.get("/api/v1/health")
assert health.status_code == 200, health.text
payload = health.json()
assert payload["status"] == "ok", payload
assert payload["version"], payload

info = client.get("/api/v1/info")
assert info.status_code == 200, info.text

# A comma separated list must still work (production setup with a fixed origin).
os.environ["ALLOWED_ORIGINS"] = "https://a.example, https://b.example"
get_settings.cache_clear()
assert get_settings().cors_origins() == ["https://a.example", "https://b.example"]

# --------------------------------------------------------------------------- #
# Request validation: a missing field must not bypass ``min_length``.
# --------------------------------------------------------------------------- #
for path in ("/api/v1/check", "/api/v1/watchlist", "/api/v1/feedback"):
    response = client.post(path, json={})
    assert response.status_code in (401, 422), (path, response.status_code, response.text)

assert client.post("/api/v1/extract", json={"text": "x" * 200_001}).status_code == 422

# With a key present, the empty watchlist/check payload must still be rejected.
assert (
    client.post(
        "/api/v1/watchlist", json={}, headers={"X-API-Key": "smoke-pro-key"}
    ).status_code
    == 422
)

# An arbitrary X-API-Key must not unlock the Pro quota.
pro = client.get("/api/v1/me", headers={"X-API-Key": "smoke-pro-key"})
assert pro.status_code == 200, pro.text
assert pro.json()["tier"] == "pro", pro.json()

fake = client.get("/api/v1/me", headers={"X-API-Key": "made-up-key"})
assert fake.status_code == 200, fake.text
assert fake.json()["tier"] == "free", fake.json()
assert fake.json()["api_key_required"] is False

# Billing is not configured: the API reports it honestly instead of a dead URL.
assert client.post("/api/v1/subscribe", json={"plan": "pro"}).json()["checkout_url"] == ""

# Watchlists are namespaced per API key and need one at all.
assert client.get("/api/v1/watchlist").status_code == 401
assert client.delete("/api/v1/watchlist/example.com").status_code == 401

store = Store()
store.add_watch({"domain": "one.example"}, "key-one")
assert [item["domain"] for item in store.list_watch("key-one")] == ["one.example"]
assert store.list_watch("key-two") == []
assert store.remove_watch("one.example", "key-two") is False
assert store.remove_watch("one.example", "key-one") is True

# --------------------------------------------------------------------------- #
# Pure services: Arabic keywords and scores for domains with no data.
# --------------------------------------------------------------------------- #
from app.services.domain_scout import calculate_flip_score  # noqa: E402
from app.services.generator import generate_suggestions  # noqa: E402

arabic = generate_suggestions(["تقنية"], ["com"], count=10, style="brandable")
assert len(arabic) == 10, arabic
# "تقنية" romanizes to "tqnya": it must influence the result, not be ignored.
assert any("tqn" in item["domain"].split(".")[0] for item in arabic), arabic

keyword_style = generate_suggestions(["tech", "ai"], ["com"], count=10, style="keyword")
assert any("-" in item["domain"].split(".")[0] for item in keyword_style), keyword_style

unknown_score, unknown_tier = calculate_flip_score("foo.invalid", None, [], "Unknown")
assert unknown_score <= 25, unknown_score
assert unknown_tier == "Low Demand", unknown_tier

# --------------------------------------------------------------------------- #
# Bulk input partitioning: report duplicates/invalid instead of dropping them.
# --------------------------------------------------------------------------- #
from app.routers.domains import _partition_domains  # noqa: E402

valid, duplicates, invalid = _partition_domains(
    ["Example.com", "example.com", "https://sub.example.com/path", "-bad.com", "", "  "]
)
assert valid == ["example.com", "sub.example.com"], valid
assert duplicates == 1, duplicates
assert invalid == ["-bad.com"], invalid

valid, duplicates, invalid = _partition_domains([])
assert (valid, duplicates, invalid) == ([], 0, [])

# The request cap is enforced before any network call happens.
oversized = [f"d{i}.com" for i in range(201)]
assert client.post("/api/v1/bulk", json={"domains": oversized}).status_code == 422

# --------------------------------------------------------------------------- #
# Rate limiting and spoof resistance (no network: an empty bulk list does no I/O).
# --------------------------------------------------------------------------- #
from starlette.requests import Request  # noqa: E402

from app.services.rate_limit import (  # noqa: E402
    RateLimiter,
    client_ip,
    limiter,
)

spoofed = Request(
    {
        "type": "http",
        "headers": [(b"x-forwarded-for", b"1.2.3.4, 9.9.9.9")],
        "client": ("127.0.0.1", 1234),
    }
)
assert client_ip(spoofed) == "9.9.9.9", client_ip(spoofed)

# Patch the settings lookup instead of relying on env re-parsing: the quota
# numbers must be deterministic for this test.
from types import SimpleNamespace  # noqa: E402
from unittest.mock import patch  # noqa: E402

fake_settings = SimpleNamespace(
    FREE_DAILY_QUOTA=2,
    PRO_DAILY_QUOTA=5,
    pro_api_keys=lambda: {"smoke-pro-key"},
)
with patch("app.services.rate_limit.get_settings", return_value=fake_settings):
    rl = RateLimiter()
    decisions = [rl.consume("1.1.1.1").allowed for _ in range(3)]
    assert decisions == [True, True, False], decisions
    assert rl.peek("1.1.1.1").remaining == 0

    # A made-up key must not unlock Pro nor start a fresh free bucket.
    fake_bucket = rl.consume("1.1.1.1", "made-up-key")
    assert fake_bucket.tier == "free", fake_bucket
    assert fake_bucket.allowed is False, fake_bucket

    # A configured key gets its own Pro bucket.
    pro_bucket = rl.consume("1.1.1.1", "smoke-pro-key")
    assert pro_bucket.tier == "pro" and pro_bucket.allowed, pro_bucket
    assert pro_bucket.remaining == 4, pro_bucket

# End-to-end quota response for a client that has used its single free unit.
one_request = SimpleNamespace(
    FREE_DAILY_QUOTA=1,
    PRO_DAILY_QUOTA=5,
    pro_api_keys=lambda: set(),
)
limiter.reset()
with patch("app.services.rate_limit.get_settings", return_value=one_request):
    assert client.post("/api/v1/bulk", json={"domains": []}).status_code == 200
    too_many = client.post("/api/v1/bulk", json={"domains": []})
    assert too_many.status_code == 429, too_many.text
    assert too_many.headers.get("X-RateLimit-Remaining") == "0", too_many.headers
limiter.reset()

# Secrets and API keys must never be echoed back in a response body.
for path in ("/api/v1/health", "/api/v1/info"):
    body = client.get(path).text
    assert "smoke-pro-key" not in body, path
    assert "PRO_API_KEYS" not in body, path
me_body = client.get("/api/v1/me", headers={"X-API-Key": "smoke-pro-key"}).text
assert "smoke-pro-key" not in me_body, me_body


# --------------------------------------------------------------------------- #
# Optional research layers: parsers, verdicts, feature gating and schemas.
# No network is used here; every upstream call is patched.
# --------------------------------------------------------------------------- #
from app.services.net import SourceError  # noqa: E402
from app.services.pricing import parse_pricing  # noqa: E402
from app.services.history import _ts_to_date, build_history  # noqa: E402
from app.services.registrar import check_availability  # noqa: E402
from app.services.trademark import parse_trademark_payload  # noqa: E402
from app.services.expired import normalize_aftermarket, normalize_closeout  # noqa: E402

assert _ts_to_date("20020120142510") == "2002-01-20"
assert _ts_to_date("2026-10-20T21:19:03") == "2026-10-20"
assert _ts_to_date("not-a-date") == ""

price_table = parse_pricing(
    {
        "status": "SUCCESS",
        "pricing": {
            "com": {"registration": "11.81", "renewal": "11.81", "transfer": "11.81"},
            "io": {"registration": "28.12", "renewal": "51.80", "transfer": "51.80"},
            "junk": {},
        },
    }
)
assert set(price_table) == {"com", "io"}, price_table
assert price_table["io"]["renewal"] == 51.8, price_table["io"]
try:
    parse_pricing({"status": "ERROR", "message": "nope"})
    raise AssertionError("an error payload must not become a price table")
except SourceError:
    pass

tm_hits, tm_total = parse_trademark_payload(
    {"count": 3, "results": [{"wordmark": "NIKE", "serialNumber": "123", "status": "LIVE"}]}
)
assert tm_total == 3 and tm_hits[0]["wordmark"] == "NIKE", tm_hits
try:
    parse_trademark_payload({"unexpected": []})
    raise AssertionError("unknown USPTO shapes must raise, not report zero hits")
except SourceError:
    pass

closeouts = normalize_closeout(
    {"status": "SUCCESS", "closeouts": [{"domain": "Example.COM", "tld": "com", "price": 11}]}
)
assert closeouts[0]["domain"] == "example.com", closeouts
assert closeouts[0]["price"] == "$11.00", closeouts
aftermarket = normalize_aftermarket(
    {
        "status": "SUCCESS",
        "listings": [{"domain": "fun.now", "price": 4988800, "priceDisplay": "$49,888.00"}],
    }
)
assert aftermarket[0]["price"] == "$49,888.00", aftermarket

with (
    patch(
        "app.services.history.fetch_rdap",
        return_value={
            "registered": True,
            "registrar": "Example Registrar",
            "created": "1995-08-14",
            "expires": "2027-08-13",
            "updated": "",
            "statuses": ["clientTransferProhibited"],
            "events": [{"date": "1995-08-14", "action": "registration"}],
            "state": "ok",
        },
    ),
    patch(
        "app.services.history.fetch_wayback",
        return_value={"first_snapshot": "2002-01-20", "last_snapshot": "2026-12-01", "state": "ok"},
    ),
    patch(
        "app.services.history.fetch_certificates",
        side_effect=SourceError("crt.sh unavailable"),
    ),
):
    report = build_history("example.com")
assert report["found"] is True, report
assert report["created"] == "1995-08-14", report
assert report["partial"] is True, report
assert [s["status"] for s in report["sources"]] == ["ok", "ok", "error"], report["sources"]

with (
    patch(
        "app.services.registrar.rdap_probe",
        return_value={"status": "not_found", "detail": "", "source_url": "https://rdap.test"},
    ),
    patch(
        "app.services.registrar.porkbun_check",
        return_value={"checked": False, "configured": False, "available": None, "message": ""},
    ),
):
    verdict, _ = check_availability("maybe-free.example")
assert verdict["verdict"] == "likely_available", verdict
assert verdict["confidence"] == "low", verdict

with (
    patch(
        "app.services.registrar.rdap_probe",
        return_value={"status": "not_found", "detail": "", "source_url": "https://rdap.test"},
    ),
    patch(
        "app.services.registrar.porkbun_check",
        return_value={"checked": True, "configured": True, "available": True, "price": "9.73"},
    ),
):
    verdict, _ = check_availability("confirmed-free.example")
assert verdict["verdict"] == "available_confirmed", verdict
assert verdict["confidence"] == "high", verdict

# Feature gating: a missing flag/key must be a clearly labelled 503.
assert client.get("/api/v1/trademark?q=nike").status_code == 503
assert client.get("/api/v1/expired?q=tech").status_code == 503

disabled = SimpleNamespace(FEATURE_PRICING_ENABLED=False, FEATURE_HISTORY_ENABLED=False)
with patch("app.routers.pricing.get_settings", return_value=disabled):
    assert client.get("/api/v1/pricing").status_code == 503
    assert client.get("/api/v1/availability?domain=example.com").status_code == 503
with patch("app.routers.history.get_settings", return_value=disabled):
    assert client.get("/api/v1/history?domain=example.com").status_code == 503

# Success paths with patched sources (schemas and response wiring only).
enabled = SimpleNamespace(FEATURE_PRICING_ENABLED=True, FEATURE_HISTORY_ENABLED=True)
history_sample = {
    "domain": "example.com",
    "found": True,
    "registrar": "Example Registrar",
    "created": "1995-08-14",
    "expires": "2027-08-13",
    "archive": {"first_snapshot": "2002-01-20", "last_snapshot": "2026-12-01"},
    "certificates": {"count": 7, "first_seen": "2010-01-01"},
    "sources": [
        {"name": "RDAP", "url": "https://rdap.test", "status": "ok", "fetched_at": "2026-12-08T00:00:00Z"}
    ],
    "partial": False,
    "checked_at": "2026-12-08T00:00:00Z",
    "disclaimer": "estimate",
}
with (
    patch("app.routers.history.get_settings", return_value=enabled),
    patch("app.routers.history.get_history", return_value=(history_sample, False)),
):
    response = client.get("/api/v1/history?domain=example.com")
assert response.status_code == 200, response.text
assert response.json()["archive"]["first_snapshot"] == "2002-01-20", response.json()

pricing_sample = {
    "tlds": [{"tld": "com", "registration": 11.81, "renewal": 11.81, "transfer": 11.81}],
    "count": 1,
    "available_count": 812,
    "source": "Porkbun public pricing API",
    "fetched_at": "2026-12-08T00:00:00Z",
    "disclaimer": "list price",
}
with (
    patch("app.routers.pricing.get_settings", return_value=enabled),
    patch("app.routers.pricing.get_pricing", return_value=(pricing_sample, False)),
):
    response = client.get("/api/v1/pricing?tlds=com")
assert response.status_code == 200, response.text
assert response.json()["tlds"][0]["registration"] == 11.81, response.json()

# Regression: the real service already puts ``cached`` inside its payload, so the
# router must not pass it twice (that raised TypeError and returned 500 in prod).
from app.services.pricing import cache as pricing_cache  # noqa: E402

pricing_cache.delete("pricing:v2:porkbun")
with (
    patch("app.routers.pricing.get_settings", return_value=enabled),
    patch(
        "app.services.pricing.fetch_pricing",
        return_value={
            "com": {"tld": "com", "registration": 11.81, "renewal": 11.81,
                    "transfer": 11.81, "currency": "USD"},
            "io": {"tld": "io", "registration": 28.12, "renewal": 51.8,
                   "transfer": 51.8, "currency": "USD"},
        },
    ),
):
    response = client.get("/api/v1/pricing?tlds=com,io")
assert response.status_code == 200, response.text
body = response.json()
assert body["count"] == 2, body
assert body["available_count"] == 2, body
assert body["cached"] is False, body

with (
    patch("app.routers.trademark.trademark_configured", return_value=True),
    patch(
        "app.routers.trademark.search_trademarks",
        return_value=(
            {
                "query": "nike",
                "hits": [{"wordmark": "NIKE", "serial_number": "123"}],
                "count": 1,
                "total": 1,
                "source": "USPTO Open Data Portal",
                "fetched_at": "2026-12-08T00:00:00Z",
                "notice": "not legal advice",
            },
            False,
        ),
    ),
):
    response = client.get("/api/v1/trademark?q=nike")
assert response.status_code == 200, response.text
assert response.json()["hits"][0]["wordmark"] == "NIKE", response.json()

with (
    patch("app.routers.expired.expired_configured", return_value=True),
    patch(
        "app.routers.expired.search_expired",
        return_value=(
            {
                "query": "tech",
                "items": [{"domain": "example.com", "kind": "closeout", "price": "$11.00"}],
                "count": 1,
                "sources": [],
                "fetched_at": "2026-12-08T00:00:00Z",
                "notice": "live listings",
            },
            False,
        ),
    ),
):
    response = client.get("/api/v1/expired?q=tech")
assert response.status_code == 200, response.text
assert response.json()["items"][0]["domain"] == "example.com", response.json()

# Invalid input must be rejected before any upstream call.
with patch("app.routers.pricing.get_settings", return_value=enabled):
    assert client.get("/api/v1/history?domain=%20%20").status_code == 422
    assert client.get("/api/v1/availability?domain=-bad.com").status_code == 422

limiter.reset()
print("optional research layers OK")

print("backend smoke test OK — health", payload["status"], "v" + payload["version"])
