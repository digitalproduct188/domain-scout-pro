# DomainScout Pro — API Contract v1

Base path: `/api/v1`
All responses are JSON. Errors use `{"detail": "..."}` with proper HTTP status codes.
CORS is open for the website; production may restrict origins via `ALLOWED_ORIGINS`.

## Health
`GET /api/v1/health`
```json
{ "status": "ok", "version": "2.1.0", "timestamp": "2026-01-01T00:00:00Z" }
```

## Domain result object (`DomainResult`)
This is the canonical object returned by check/bulk and used by web + app.

```json
{
  "id": "a1b2c3d4",
  "domain": "example.com",
  "status": "Available | For Sale | Parked | Developed | Expired | Unknown | Invalid",
  "note": "human readable detail",
  "http_code": "200",
  "title": "Example",
  "registrar": "Namecheap, Inc.",
  "created": "2010-05-01",
  "expires": "2027-05-01",
  "days_left": "150",
  "redirect_to": "",
  "emails": "info@example.com",
  "tlds_taken": [".com", ".net"],
  "flip_score": 82,
  "flip_tier": "Premium Gem",
  "estimated_value": "$1,200 - $2,500",
  "confidence": "high",
  "register_url": "https://...&aff=YOURTAG",
  "market_url": "https://...&aff=YOURTAG",
  "trademark_url": "https://tmsearch.uspto.gov/...",
  "pitch": {"subject": "...", "body": "..."},
  "checked_at": "2026-01-01T00:00:00Z"
}
```

## Check single domain
`POST /api/v1/check`
Request:
```json
{ "domain": "example.com", "options": { "timeout": 8, "do_tlds": true } }
```
Response: a single `DomainResult` object.

## Bulk check
`POST /api/v1/bulk`
Request:
```json
{ "domains": ["a.com", "b.com"], "options": { "timeout": 8, "do_tlds": true } }
```
Response:
```json
{
  "results": [DomainResult, ...],
  "summary": {
    "total": 2,
    "available": 1,
    "for_sale": 0,
    "parked": 1,
    "developed": 0,
    "expired": 0,
    "avg_score": 71
  },
  "duplicates_removed": 1,
  "invalid_domains": ["-bad.com"]
}
```

Notes:
- `domains` accepts at most **200** entries (`422` above that, before any network call).
- Inputs are normalized (case, scheme, `www.`, path/port) and de-duplicated.
  `duplicates_removed` counts repeated names after the first valid occurrence;
  `invalid_domains` echoes the entries that are not valid domain names (they are
  never sent to WHOIS/DNS).
- One request counts as **one** unit of the daily quota, regardless of how many
  domains it contains. The quota is per IP unless a valid `X-API-Key` is sent.
  A quota of N grants exactly N requests; the N+1th returns `429`.
- Quota errors return `429` with `X-RateLimit-Remaining: 0`.

## Extract domains / emails from text
`POST /api/v1/extract`
Request: `{ "text": "visit example.com or mail info@foo.com" }`
Response: `{ "domains": ["example.com","foo.com"], "emails": ["info@foo.com"], "count": 2 }`

## Domain name generator
`POST /api/v1/suggest`
Request:
```json
{ "keywords": ["tech","ai"], "tlds": ["com","io","ai"], "count": 20, "style": "brandable" }
```
`style` ∈ `brandable | short | keyword | premium`.
Response:
```json
{
  "suggestions": [
    { "domain": "aitechly.com", "score": 78, "tier": "Strong Flip", "available": null }
  ],
  "count": 20
}
```
`available: null` means not checked; the client may call `/check` for a definitive answer.

## Trends / stats
`GET /api/v1/trends` still exists in the API, but the website does **not** show it: the
scores come from a fixed TLD weight table, not from market data, so presenting them
as market trends would be misleading.

`GET /api/v1/stats` → `{ "total_checks": 1234, "available_found": 98, "avg_flip_score": 68, "top_tlds": [...] }`
Counters live in the memory of a single server instance and reset on deploy/restart.

## Watchlist (local-first; requires `X-API-Key` and is scoped to that key)
`GET /api/v1/watchlist` → `{ "items": [DomainResult, ...] }` (401 without `X-API-Key`)
`POST /api/v1/watchlist` → `{ "domain": "..." }` → `{ "ok": true, "item": DomainResult }`
`DELETE /api/v1/watchlist/{domain}` → `{ "ok": true }`

## Premium / subscription (not configured — no plan can be purchased)
`GET /api/v1/me` → `{ "tier": "free|pro", "daily_quota": 100, "used_today": 3, "api_key_required": false }`
`POST /api/v1/subscribe` → `{ "checkout_url": "", "provider": "stripe" }` while
`STRIPE_CHECKOUT_URL` is empty (the provider field just echoes the requested one).
The website has no pricing page and no checkout button.

## Feedback
`POST /api/v1/feedback` → `{ "message": "...", "email": "" }` → `{ "ok": true }`

## Auth (optional)
Send header `X-API-Key: <key>` to raise quota. The key must be listed in `PRO_API_KEYS`; other keys stay on the free daily quota.
