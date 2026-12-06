/* Shared constants for DomainScout Pro — Domain Analyzer (MV3). */

export const VERSION = '1.0.0';

/** Production API. Must also appear in manifest.json → host_permissions. */
export const DEFAULT_API_BASE = 'https://domainscout-api.onrender.com/api/v1';

/** Public website. Change this once the website is deployed. */
export const SITE_URL = 'https://domain-scout-pro.digitalproduct188.workers.dev';

/** Privacy page shipped inside the extension (always reachable offline). */
export const PRIVACY_PAGE = 'privacy.html';

export const DEFAULT_SETTINGS = {
  apiBase: DEFAULT_API_BASE,
  apiKey: '',
  lang: 'auto'
};

/** Result cache lifetime (ms) — avoids hitting the quota twice for one domain. */
export const CACHE_TTL_MS = 10 * 60 * 1000;

/** Timeout for one /check call. Render free tier wakes up in ~30-60s. */
export const REQUEST_TIMEOUT_MS = 78_000;

export const MAX_BULK_DOMAINS = 25;
