# DomainScout Pro — FastAPI backend

Production-ready REST API for domain flipping research: WHOIS/DNS/HTTP checks,
flip scores, estimated value ranges, name generation, text extraction, CSV
export, watchlists and lightweight quota/billing placeholders.

All endpoints follow [`docs/API_CONTRACT.md`](../docs/API_CONTRACT.md).

## Quick start

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # edit affiliate links before going live
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Open <http://localhost:8000/docs> for interactive Swagger UI, or
<http://localhost:8000/> for service info.

Run with Docker:

```bash
docker build -t domainscout-api .
docker run -d -p 8000:8000 --env-file .env domainscout-api
```

## Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/` | Service info (also `/health` alias) |
| GET | `/api/v1/health` | Liveness probe with version and UTC timestamp |
| POST | `/api/v1/check` | Analyze one domain → `DomainResult` |
| POST | `/api/v1/bulk` | Parallel analysis (8 workers) → results + summary |
| POST | `/api/v1/extract` | Extract domains and emails from text |
| POST | `/api/v1/export` | Download results as `text/csv` |
| POST | `/api/v1/suggest` | Generate unique domain ideas (4 styles) |
| GET | `/api/v1/trends` | Trending TLDs and keywords |
| GET | `/api/v1/stats` | In-process check statistics |
| GET | `/api/v1/me` | Tier, daily quota and usage |
| GET | `/api/v1/history` | RDAP events + Wayback snapshots + crt.sh history |
| GET | `/api/v1/pricing` | Porkbun TLD price list (popular, explicit or `all`) |
| GET | `/api/v1/availability` | RDAP evidence + optional registrar confirmation |
| GET | `/api/v1/trademark` | USPTO search (needs a key, else 503) |
| GET | `/api/v1/expired` | Porkbun closeout/aftermarket listings (needs keys, else 503) |
| POST | `/api/v1/subscribe` | Checkout URL placeholder |
| POST | `/api/v1/feedback` | Store feedback |
| GET/POST | `/api/v1/watchlist` | List/add watched domains |
| DELETE | `/api/v1/watchlist/{domain}` | Remove a watched domain |

Example:

```bash
curl -X POST http://localhost:8000/api/v1/check \
  -H 'Content-Type: application/json' \
  -d '{"domain":"example.com","options":{"timeout":8,"do_tlds":true}}'
```

Blocking WHOIS/DNS/HTTP work from `domain_scout.py` is always executed via
`asyncio.to_thread()`, and repeated lookups are served from a thread-safe TTL
cache. Bulk checks use a bounded `ThreadPoolExecutor` (max 8 workers).

## Environment variables

| Variable | Default | Notes |
|---|---|---|
| `APP_NAME` | `DomainScout Pro` | Service title |
| `API_V1_PREFIX` | `/api/v1` | Base path for all API endpoints |
| `ALLOWED_ORIGINS` | `*` | `*` (open CORS) or comma-separated origins |
| `AFFILIATE_REGISTER_URL` | Namecheap registration URL | Supports `{domain}` placeholder |
| `AFFILIATE_MARKET_URL` | Sedo search URL | Supports `{domain}` placeholder |
| `AFFILIATE_TAG` | `YOURTAG` | Appended as `aff=` to affiliate links |
| `REDIS_URL` | unset | Reserved for a future shared cache |
| `FREE_DAILY_QUOTA` | `100` | Per-IP requests/day without a key |
| `PRO_DAILY_QUOTA` | `1000` | Requests/day for a key listed in `PRO_API_KEYS` |
| `PRO_API_KEYS` | empty | Comma-separated valid Pro keys (empty disables Pro) |
| `CACHE_TTL_SECONDS` | `3600` | Check result cache lifetime |
| `DEBUG` | `false` | Enables debug logging / FastAPI debug mode |
| `STRIPE_CHECKOUT_URL` | empty | Set a real payment link to enable checkout |
| `PLAY_BILLING_URL` | placeholder | Replace before accepting payments |
| `FEATURE_HISTORY_ENABLED` | `true` | RDAP/Wayback/crt.sh; no key required |
| `FEATURE_PRICING_ENABLED` | `true` | TLD prices + availability layers |
| `FEATURE_TRADEMARK_ENABLED` | `false` | Requires `USPTO_API_KEY` |
| `FEATURE_EXPIRED_ENABLED` | `false` | Requires both Porkbun keys |
| `PORKBUN_API_KEY` / `PORKBUN_SECRET_API_KEY` | empty | Read-only; server-side only |
| `USPTO_API_KEY` | empty | Free key from `data.uspto.gov/apikey` |
| `USPTO_API_URL` | `https://api.uspto.gov/api/v1/trademark/search` | Configurable federal endpoint |
| `HISTORY_TIMEOUT_SECONDS` | `12` | Per-source timeout |
| `HISTORY_CACHE_SECONDS` | `21600` | Complete history cache (6h) |
| `PRICING_CACHE_SECONDS` | `86400` | Porkbun pricing cache (24h) |
| `PORKBUN_TIMEOUT_SECONDS` | `12` | Porkbun request timeout |
| `USPTO_TIMEOUT_SECONDS` | `15` | USPTO request timeout |

Send `X-API-Key: <key>` to switch from the free to the Pro quota. The key must
appear in `PRO_API_KEYS`; any other value stays on the free quota (and shares
the anonymous bucket, so rotating made-up keys does not reset it). A `429` is
returned only after the daily quota is exceeded.

## Deployment

### Render

Create a **Web Service**, set Runtime to Python 3.11, Build command
`pip install -r requirements.txt`, Start command
`uvicorn app.main:app --host 0.0.0.0 --port $PORT`, and copy the variables from
`.env.example` (especially `ALLOWED_ORIGINS` and affiliate URLs).

### Railway

```bash
railway init
railway up          # auto-detects the Python start command from requirements.txt
```

Set the start command to `uvicorn app.main:app --host 0.0.0.0 --port $PORT` and
add the environment variables from `.env.example`.

### Fly.io

```bash
fly launch --name domain-scout-api
fly deploy
```

`Dockerfile` in this directory is used automatically; set secrets with
`fly secrets set AFFILIATE_TAG=... ALLOWED_ORIGINS=...`.

### VPS / any Docker host

```bash
docker build -t domainscout-api .
docker run -d --restart unless-stopped -p 8000:8000 --env-file .env domainscout-api
```

Terminate TLS with Nginx/Caddy in front of the container.

## WHOIS / port 43 note

Classic WHOIS uses **outbound TCP port 43**. Some cloud providers (and mobile
networks) block it, which makes registrar/creation/expiry data unavailable. The
underlying `domain_scout.py` falls back to DNS-over-HTTPS (Google / Cloudflare)
for DNS records, so availability and flip scores still work; date and registrar
fields may simply remain empty. If you need full WHOIS, allow port 43 egress or
proxy WHOIS queries through a host that permits it.

## Project layout

```
backend/
├── app/
│   ├── main.py            # FastAPI app, CORS, errors, startup, routers
│   ├── config.py          # pydantic-settings environment configuration
│   ├── schemas.py         # Pydantic v2 request/response models
│   ├── routers/           # domains, generator, analytics, watchlist, system
│   └── services/          # domain_scout, cache, generator, value, store, rate_limit
├── requirements.txt
├── Dockerfile
└── .env.example
```

This API is for research only — always verify trademark and local regulations
before acquiring a domain.
