/* Tiny promise wrappers around chrome.storage.local + shared keys. */

import { DEFAULT_SETTINGS, CACHE_TTL_MS } from './config.js';

const KEYS = {
  settings: 'ds_settings',
  cache: 'ds_cache',
  watchlist: 'ds_watchlist',
  pending: 'ds_pending_domain',
  last: 'ds_last_result'
};

function get(keys) {
  return new Promise((resolve) => chrome.storage.local.get(keys, (v) => resolve(v || {})));
}

function set(items) {
  return new Promise((resolve) => chrome.storage.local.set(items, () => resolve()));
}

export async function getSettings() {
  const store = await get([KEYS.settings]);
  const saved = store[KEYS.settings] || {};
  const merged = { ...DEFAULT_SETTINGS, ...saved };
  if (!merged.apiBase || typeof merged.apiBase !== 'string') merged.apiBase = DEFAULT_SETTINGS.apiBase;
  return merged;
}

export async function saveSettings(patch) {
  const current = await getSettings();
  const next = { ...current, ...patch };
  await set({ [KEYS.settings]: next });
  return next;
}

/* ------------------------------------------------------------------ cache */
export async function readCache(domain) {
  const store = await get([KEYS.cache]);
  const cache = store[KEYS.cache] || {};
  const hit = cache[domain];
  if (!hit || !hit.at || Date.now() - hit.at > CACHE_TTL_MS) return null;
  return hit.result || null;
}

export async function writeCache(domain, result) {
  const store = await get([KEYS.cache]);
  const cache = store[KEYS.cache] || {};
  cache[domain] = { at: Date.now(), result };
  // Keep the cache small: 40 most recent domains only.
  const entries = Object.entries(cache).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  const trimmed = Object.fromEntries(entries.slice(0, 40));
  await set({ [KEYS.cache]: trimmed });
}

export async function clearCache() {
  await set({ [KEYS.cache]: {} });
}

/* -------------------------------------------------------------- watchlist */
export async function getWatchlist() {
  const store = await get([KEYS.watchlist]);
  return Array.isArray(store[KEYS.watchlist]) ? store[KEYS.watchlist] : [];
}

export async function isWatched(domain) {
  const list = await getWatchlist();
  return list.some((item) => item.domain === domain);
}

export async function addWatch(domain, meta = {}) {
  const list = await getWatchlist();
  if (list.some((item) => item.domain === domain)) return list;
  list.unshift({ domain, added_at: new Date().toISOString(), ...meta });
  await set({ [KEYS.watchlist]: list.slice(0, 200) });
  return list;
}

export async function removeWatch(domain) {
  const list = await getWatchlist();
  const next = list.filter((item) => item.domain !== domain);
  await set({ [KEYS.watchlist]: next });
  return next;
}

/* ------------------------------------------------------- transient values */
export async function setPendingDomain(domain) {
  await set({ [KEYS.pending]: { domain, at: Date.now() } });
}

export async function takePendingDomain() {
  const store = await get([KEYS.pending]);
  const value = store[KEYS.pending];
  if (!value || !value.domain) return null;
  if (Date.now() - (value.at || 0) > 60_000) return null;
  await set({ [KEYS.pending]: null });
  return value.domain;
}

export async function setLastResult(result) {
  await set({ [KEYS.last]: result || null });
}

export async function getLastResult() {
  const store = await get([KEYS.last]);
  return store[KEYS.last] || null;
}
