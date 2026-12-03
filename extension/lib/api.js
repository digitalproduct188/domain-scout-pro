/* DOM-free API client + domain helpers. Used by popup, options and worker. */

import { REQUEST_TIMEOUT_MS } from './config.js';

const TLD_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,24}$/i;

/** Turn arbitrary user text ("https://www.Example.com/path") into "example.com". */
export function normalizeDomain(input) {
  if (!input) return '';
  let value = String(input).trim().toLowerCase();
  if (!value) return '';
  if (value.includes('://')) {
    try {
      value = new URL(value).hostname;
    } catch {
      return '';
    }
  } else {
    value = value.split(/[/?#]/)[0];
  }
  value = value.replace(/^www\./, '').replace(/\.$/, '').replace(/:\d+$/, '');
  if (!TLD_RE.test(value)) return '';
  return value;
}

/** Hostname of a tab URL, or null for restricted pages. */
export function domainFromUrl(url) {
  if (!url) return null;
  if (/^(chrome|chrome-extension|edge|about|devtools|view-source|moz-extension):/i.test(url)) return null;
  if (/^(file|data|blob):/i.test(url)) return null;
  try {
    const host = new URL(url).hostname;
    if (!host || !host.includes('.')) return null;
    if (host === 'localhost') return null;
    return normalizeDomain(host) || null;
  } catch {
    return null;
  }
}

/** Pull every likely domain out of a block of text (menu selection support). */
export function extractDomains(text) {
  if (!text) return [];
  const found = new Set();
  const matches = String(text).match(/(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,24}/gi) || [];
  for (const raw of matches) {
    const domain = normalizeDomain(raw);
    if (domain) found.add(domain);
  }
  return [...found].slice(0, 25);
}

export function apiRoot(settings) {
  const base = (settings?.apiBase || '').trim().replace(/\/+$/, '');
  return base || '';
}

export function originPattern(url) {
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.hostname}/*`;
  } catch {
    return null;
  }
}

async function request(settings, path, { method = 'GET', body, timeout = REQUEST_TIMEOUT_MS } = {}) {
  const root = apiRoot(settings);
  if (!root) return { ok: false, code: 'config' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (settings?.apiKey) headers['X-API-Key'] = settings.apiKey;

  try {
    const res = await fetch(root + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      signal: controller.signal
    });

    let payload = null;
    const textBody = await res.text();
    if (textBody) {
      try {
        payload = JSON.parse(textBody);
      } catch {
        payload = null;
      }
    }

    if (!res.ok) {
      return { ok: false, code: String(res.status), status: res.status, payload };
    }
    return { ok: true, payload, status: res.status, headers: res.headers };
  } catch (err) {
    if (err && err.name === 'AbortError') return { ok: false, code: 'timeout' };
    return { ok: false, code: 'network' };
  } finally {
    clearTimeout(timer);
  }
}

/** GET /health — cheap reachability probe used by the options page. */
export async function ping(settings) {
  const res = await request(settings, '/health', { timeout: 20_000 });
  if (!res.ok) return res;
  return { ok: true, payload: res.payload || {} };
}

/** POST /check → DomainResult. */
export async function checkDomain(settings, domain) {
  return request(settings, '/check', {
    method: 'POST',
    body: { domain, options: { timeout: 8, do_tlds: true } }
  });
}

/** POST /bulk → { results: DomainResult[] } (used by "extract domains"). */
export async function checkBulk(settings, domains) {
  return request(settings, '/bulk', {
    method: 'POST',
    body: { domains, options: { timeout: 8, do_tlds: false } },
    timeout: REQUEST_TIMEOUT_MS + 20_000
  });
}

/** Watchlist mirroring is best effort — the local list is the source of truth. */
export async function syncWatchlist(settings, domain, action = 'add') {
  if (!settings?.apiKey) return { ok: false, code: 'no-key' };
  if (action === 'add') {
    return request(settings, '/watchlist', { method: 'POST', body: { domain }, timeout: 15_000 });
  }
  return request(settings, '/watchlist/' + encodeURIComponent(domain), {
    method: 'DELETE',
    timeout: 15_000
  });
}

/** Map an API failure to a translation key. */
export function errorKeyFor(res) {
  const code = String(res?.code || '');
  if (code === 'timeout') return 'errTimeout';
  if (code === 'network') return 'errNetwork';
  if (code === '404') return 'err404';
  if (code === '429') return 'err429';
  if (code === '422' || code === '400') return 'err422';
  if (code === 'empty') return 'errEmpty';
  return 'errServer';
}
