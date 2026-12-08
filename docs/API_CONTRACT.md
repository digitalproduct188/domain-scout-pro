# DomainScout Pro — API Contract v1

Base path: `/api/v1`
All responses are JSON. Errors use `{"detail": "..."}` with proper HTTP status codes.
CORS is open for the website; production may restrict origins via `ALLOWED_ORIGINS`.

## Health
`GET /api/v1/health`
```json
{ "status": "ok", "version": "2.2.0", "timestamp": "2026-01-01T00:00:00Z" }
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

## Optional research layers (v2.2)
Each layer is behind its own flag and reports its sources. When a layer is not
configured the endpoint returns **503** with an explanatory Arabic `detail` and
makes no claim. A failing upstream source never removes the other sources from
the response; the affected entry is marked `status: "error"` and the top-level
`partial` flag becomes `true`.

Shared source object:
```json
{ "name": "RDAP (rdap.org)", "url": "https://rdap.org/domain/example.com",
  "status": "ok | empty | error | skipped", "fetched_at": "2026-12-08T00:00:00Z",
  "detail": "short reason when it failed" }
```

### Domain history — `GET /api/v1/history?domain=example.com`
Flag: `FEATURE_HISTORY_ENABLED` (default `true`, no key needed).
Cache: 6h for complete reports; partial reports are not cached.

Sources: RDAP (registration/expiry/status events), Wayback CDX (first and last
successful snapshot), crt.sh (certificate count and first/last issuance).

```json
{
  "domain": "example.com", "found": true, "registrar": "RESERVED-IANA",
  "created": "1995-08-14", "expires": "2027-08-13", "updated": "",
  "statuses": ["clientTransferProhibited"],
  "events": [{"date": "1995-08-14", "action": "registration"}],
  "archive": {"first_snapshot": "2002-01-20", "last_snapshot": "2026-12-01", "source": "Wayback Machine CDX"},
  "certificates": {"count": 7, "first_seen": "2010-01-01", "last_seen": "2026-01-01",
                   "source": "crt.sh", "scope": "domain and subdomains"},
  "sources": [SourceObject], "partial": false, "errors": [],
  "checked_at": "2026-12-08T00:00:00Z", "cached": false,
  "disclaimer": "…"
}
```
`found` means at least one public archive/registration record exists. A missing
RDAP record is **not** evidence of availability.

### TLD pricing — `GET /api/v1/pricing?tlds=com,io,ai`
Flag: `FEATURE_PRICING_ENABLED` (default `true`). Source: Porkbun public
`/pricing/get`, no key, cached 24h. Without `tlds` the popular list (20 TLDs) is
returned; `tlds=all` returns every TLD in the source table (sorted); explicit
lists are capped at 100 and unknown TLDs are listed in `missing`.

```json
{
  "tlds": [{"tld": "com", "registration": 11.81, "renewal": 11.81,
            "transfer": 11.81, "currency": "USD"}],
  "count": 1, "available_count": 812, "missing": [], "currency": "USD",
  "source": "Porkbun public pricing API", "source_url": "https://api.porkbun.com/api/json/v3/pricing/get",
  "fetched_at": "2026-12-08T00:00:00Z", "cached": false, "disclaimer": "…"
}
```
These are list prices, not an offer; first-year promos and premium fees can
change the checkout total.

### Availability evidence — `GET /api/v1/availability?domain=example.com`
Flag: `FEATURE_PRICING_ENABLED`. Two explicit layers:
1. RDAP (always): `registered | not_found | error`.
2. Porkbun `checkDomain` (only when `PORKBUN_API_KEY` and
   `PORKBUN_SECRET_API_KEY` exist): `available: true | false | null`.

`verdict` is one of:
| verdict | evidence | confidence |
|---|---|---|
| `registered` | RDAP record exists, or registrar says taken | `high` |
| `available_confirmed` | registrar says available | `high` |
| `likely_available` | RDAP 404 and no registrar confirmation | `low` |
| `unknown` | no usable evidence | `low` |

```json
{
  "domain": "example.com", "verdict": "registered", "confidence": "high",
  "explanation": "…",
  "rdap": {"status": "registered", "detail": "…", "source_url": "…"},
  "registrar": {"checked": false, "configured": false, "available": null,
                 "message": "…", "price": "", "regular_price": "", "premium": ""},
  "checked_at": "2026-12-08T00:00:00Z", "cached": false,
  "sources": [SourceObject], "disclaimer": "…"
}
```
`likely_available` is the strongest verdict possible without registrar keys and
is never presented as confirmed. Cache: 60s.

### Trademark search — `GET /api/v1/trademark?q=brand`
Flags: `FEATURE_TRADEMARK_ENABLED=true` **and** `USPTO_API_KEY` (free from
<https://data.uspto.gov/apikey>). Endpoint configurable via `USPTO_API_URL`.

```json
{
  "query": "brand", "hits": [{"wordmark": "BRAND", "serial_number": "123",
  "registration_number": "456", "status": "LIVE", "owner": "…",
  "class_codes": "9", "filing_date": "2020-01-01"}],
  "count": 1, "total": 1, "source": "USPTO Open Data Portal",
  "search_url": "https://tmsearch.uspto.gov/…", "fetched_at": "…",
  "cached": false, "notice": "US federal search only; not legal advice."
}
```
If the federal response has no recognisable result list, the endpoint returns
502 rather than an empty "no trademarks" claim. The public USPTO search link
works without any key.

> Verification status: the key-less behaviour (403) and the free key issuance
> were verified, but no authenticated response was ever exercised because no
> key has been supplied. Treat the normalisation as **unverified** until the
> key is added and one real query is compared against tmsearch.uspto.gov.

### Expired / aftermarket — `GET /api/v1/expired?q=tech&limit=20&source=both`
Flags: `FEATURE_EXPIRED_ENABLED=true` and both Porkbun read-only keys.
Sources: `GET /closeout/search` and `GET /aftermarket/search`, called with the
keys in headers (`X-API-Key`, `X-Secret-API-Key`) — never in the URL.

```json
{
  "query": "tech", "items": [{"domain": "example.com", "tld": "com",
  "kind": "closeout", "source": "Porkbun closeout", "price": "$11.00",
  "end_time": "2026-12-10", "url": "https://porkbun.com/checkout/search?q=example.com"}],
  "count": 1, "source_mode": "both", "sources": [SourceObject],
  "partial": false, "errors": [], "fetched_at": "…", "cached": false,
  "notice": "…"
}
```
`source=closeout` browses without a keyword; aftermarket requires `q`. One
failing source is labelled and the other is still returned. Cache: 5 minutes.
Prices are reported values (`priceDisplay` when present), never estimates.

## Premium / subscription (not configured — no plan can be purchased)
`GET /api/v1/me` → `{ "tier": "free|pro", "daily_quota": 100, "used_today": 3, "api_key_required": false }`
`POST /api/v1/subscribe` → `{ "checkout_url": "", "provider": "stripe" }` while
`STRIPE_CHECKOUT_URL` is empty (the provider field just echoes the requested one).
The website has a **TLD price-list** page (registrar list prices, no plan can be
purchased) and no checkout button.

## Feedback
`POST /api/v1/feedback` → `{ "message": "...", "email": "" }` → `{ "ok": true }`

## Auth (optional)
Send header `X-API-Key: <key>` to raise quota. The key must be listed in `PRO_API_KEYS`; other keys stay on the free daily quota.
