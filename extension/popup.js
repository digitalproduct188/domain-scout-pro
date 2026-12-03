/* DomainScout Pro — popup controller (vanilla ES module, no build step). */

import { PRIVACY_PAGE } from './lib/config.js';
import {
  checkDomain,
  domainFromUrl,
  normalizeDomain,
  errorKeyFor,
  syncWatchlist
} from './lib/api.js';
import {
  getSettings,
  readCache,
  writeCache,
  getWatchlist,
  addWatch,
  removeWatch,
  takePendingDomain,
  setLastResult
} from './lib/storage.js';
import { applyI18n, resolveLang, statusLabel, t } from './lib/i18n.js';

const $ = (id) => document.getElementById(id);

const ICON_GLOBE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%238fa3c8" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18"/></svg>'
  );

const state = {
  lang: 'en',
  settings: null,
  domain: '',
  result: null,
  fromCache: false,
  view: 'analyze',
  loading: false
};

/* ------------------------------------------------------------------ helpers */
function show(id) {
  for (const el of document.querySelectorAll('#content > section')) el.hidden = true;
  const target = $(id);
  if (target) target.hidden = false;
}

function setBadgeClass(node, status) {
  node.className = 'status-badge';
  const map = {
    Available: 'ok',
    'For Sale': 'sale',
    Developed: 'dev',
    Parked: 'park',
    Expired: 'bad',
    Invalid: 'bad'
  };
  const cls = map[status];
  if (cls) node.classList.add(cls);
}

function scoreColor(score) {
  if (score >= 75) return '#2ee6a8';
  if (score >= 50) return '#38e0c7';
  if (score >= 30) return '#ffc857';
  return '#ff8f6b';
}

function fmtDate(value) {
  if (!value) return '—';
  const raw = String(value).slice(0, 10);
  return raw || '—';
}

/* ----------------------------------------------------------------- rendering */
function renderResult(result, { cached = false } = {}) {
  state.result = result;
  const lang = state.lang;

  const score = Math.max(0, Math.min(100, Number(result.flip_score) || 0));
  const ring = $('score-ring');
  ring.style.setProperty('--score', String(score));
  ring.style.setProperty('--ring-color', scoreColor(score));
  $('score-value').textContent = String(score);

  const status = result.status || 'Unknown';
  const badge = $('status-badge');
  badge.textContent = statusLabel(lang, status);
  setBadgeClass(badge, status);

  $('tier').textContent = result.flip_tier || '—';

  const valueNode = $('est-value');
  if (result.estimated_value) {
    valueNode.hidden = false;
    valueNode.textContent = result.estimated_value;
  } else {
    valueNode.hidden = true;
  }

  $('note').textContent = result.note || '';

  const conf = String(result.confidence || 'low').toLowerCase();
  $('m-confidence').textContent = t(lang, conf === 'high' || conf === 'medium' || conf === 'low' ? conf : 'low');
  $('m-registrar').textContent = result.registrar || '—';
  $('m-expires').textContent = fmtDate(result.expires);
  $('m-days').textContent = result.days_left ? String(result.days_left) : '—';

  const tierBadge = $('domain-tier');
  if (score >= 75 && result.flip_tier) {
    tierBadge.hidden = false;
    tierBadge.textContent = result.flip_tier;
  } else {
    tierBadge.hidden = true;
  }

  const register = $('btn-register');
  if (result.register_url) register.hidden = false; else register.hidden = true;

  const market = $('btn-market');
  if (result.market_url) market.hidden = false; else market.hidden = true;

  const pitch = $('btn-pitch');
  pitch.hidden = !(result.pitch && result.pitch.body);

  $('cached-note').hidden = !cached;
  show('state-result');
  refreshWatchButton();
}

async function refreshWatchButton() {
  const btn = $('btn-watch');
  const list = await getWatchlist();
  const watched = list.some((item) => item.domain === state.domain);
  btn.classList.toggle('on', watched);
  btn.textContent = t(state.lang, watched ? 'removeWatch' : 'addWatch');
  $('watch-count').textContent = String(list.length);
}

function renderError(titleKey, detail, vars) {
  $('error-title').textContent = t(state.lang, titleKey, vars);
  $('error-detail').textContent = detail || '';
  show('state-error');
}

async function renderWatchlist() {
  const list = await getWatchlist();
  const ul = $('watch-list');
  ul.replaceChildren();
  $('watch-empty').hidden = list.length > 0;
  $('watch-count').textContent = String(list.length);

  for (const item of list) {
    const li = document.createElement('li');
    li.className = 'watch-item';

    const name = document.createElement('button');
    name.type = 'button';
    name.className = 'watch-name';
    name.style.cssText = 'border:none;background:none;color:inherit;text-align:start;cursor:pointer;padding:0;flex:1;font:inherit';
    name.textContent = item.domain;
    name.addEventListener('click', () => {
      state.domain = item.domain;
      state.result = null;
      $('current-domain').textContent = item.domain;
      switchView('analyze');
    });

    const score = document.createElement('span');
    score.className = 'watch-score';
    if (typeof item.score === 'number' && item.score > 0) score.textContent = String(item.score);

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'watch-del';
    del.setAttribute('aria-label', t(state.lang, 'removeWatch'));
    del.textContent = '✕';
    del.addEventListener('click', async () => {
      await removeWatch(item.domain);
      if (item.domain === state.domain) refreshWatchButton();
      renderWatchlist();
    });

    li.append(name, score, del);
    ul.append(li);
  }
  show('state-watchlist');
}

function switchView(view) {
  state.view = view;
  for (const tab of document.querySelectorAll('.tab')) {
    tab.classList.toggle('active', tab.dataset.view === view);
  }
  if (view === 'watchlist') {
    renderWatchlist();
  } else if (state.result && state.domain) {
    renderResult(state.result, { cached: state.fromCache });
    $('btn-refresh').hidden = false;
  } else {
    analyze({ force: false });
  }
}

/* ---------------------------------------------------------------- analysis */
async function analyze({ force = false } = {}) {
  if (!state.domain) {
    show('state-empty');
    $('btn-refresh').hidden = true;
    return;
  }
  if (state.loading) return;
  state.loading = true;
  $('btn-refresh').hidden = true;
  $('current-domain').textContent = state.domain;
  show('state-loading');

  const sub = $('loading-sub');
  sub.textContent = t(state.lang, 'checking');
  const wokeTimer = setTimeout(() => {
    sub.textContent = t(state.lang, 'waking');
  }, 6000);

  try {
    if (!force) {
      const cached = await readCache(state.domain);
      if (cached) {
        state.fromCache = true;
        clearTimeout(wokeTimer);
        renderResult(cached, { cached: true });
        $('btn-refresh').hidden = false;
        return;
      }
    }

    const res = await checkDomain(state.settings, state.domain);

    if (!res.ok) {
      if (res.code === 'network') {
        const last = await readCache(state.domain);
        if (last) {
          state.fromCache = true;
          renderResult(last, { cached: true });
          return;
        }
      }
      renderError(errorKeyFor(res), res.status ? `HTTP ${res.status}` : '', { code: res.status || '?' });
      return;
    }

    if (!res.payload || typeof res.payload !== 'object') {
      renderError('errEmpty', '');
      return;
    }

    state.fromCache = false;
    await writeCache(state.domain, res.payload);
    await setLastResult({ ...res.payload, _cached_at: Date.now() });
    renderResult(res.payload, { cached: false });
    $('btn-refresh').hidden = false;
  } finally {
    clearTimeout(wokeTimer);
    state.loading = false;
  }
}

/* ------------------------------------------------------------------- boot */
async function resolveDomain() {
  const pending = await takePendingDomain();
  if (pending) return { domain: pending, fromMenu: true };

  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs && tabs[0];
  const domain = domainFromUrl(tab && tab.url);
  return { domain: domain || '', fromMenu: false, url: tab && tab.url };
}

async function init() {
  state.settings = await getSettings();
  state.lang = resolveLang(state.settings.lang);
  applyI18n(state.lang);
  $('favicon').src = ICON_GLOBE;
  $('watch-count').textContent = String((await getWatchlist()).length);

  const { domain, fromMenu, url } = await resolveDomain();
  state.domain = normalizeDomain(domain) || '';

  if (!state.domain) {
    $('btn-refresh').hidden = true;
    const restricted = url && /^(chrome|edge|about|devtools|view-source|file|data|blob):/i.test(url);
    $('empty-sub').textContent = t(state.lang, restricted ? 'restricted' : 'errOrigin');
    show('state-empty');
    return;
  }

  $('current-domain').textContent = state.domain;
  $('btn-refresh').hidden = false;
  await analyze({ force: false });

  if (!fromMenu && state.result) {
    // Nothing else: the tab domain is already analyzed.
  }
}

/* ----------------------------------------------------------------- events */
$('btn-settings').addEventListener('click', () => chrome.runtime.openOptionsPage());
$('btn-refresh').addEventListener('click', () => analyze({ force: true }));
$('btn-error-retry').addEventListener('click', () => analyze({ force: true }));

$('btn-privacy').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL(PRIVACY_PAGE) });
});

$('btn-register').addEventListener('click', () => {
  if (state.result?.register_url) chrome.tabs.create({ url: state.result.register_url });
});
$('btn-market').addEventListener('click', () => {
  if (state.result?.market_url) chrome.tabs.create({ url: state.result.market_url });
});

$('btn-pitch').addEventListener('click', async () => {
  const body = state.result?.pitch?.body;
  if (!body) return;
  try {
    await navigator.clipboard.writeText(body);
    const btn = $('btn-pitch');
    const original = btn.textContent;
    btn.textContent = t(state.lang, 'copied');
    setTimeout(() => { btn.textContent = original; }, 1400);
  } catch {
    /* clipboard may be blocked; ignore */
  }
});

$('btn-watch').addEventListener('click', async () => {
  if (!state.domain) return;
  const list = await getWatchlist();
  const watched = list.some((item) => item.domain === state.domain);
  if (watched) {
    await removeWatch(state.domain);
    syncWatchlist(state.settings, state.domain, 'remove').catch(() => {});
  } else {
    await addWatch(state.domain, {
      score: Number(state.result?.flip_score) || 0,
      status: state.result?.status || '',
      tier: state.result?.flip_tier || ''
    });
    syncWatchlist(state.settings, state.domain, 'add').catch(() => {});
  }
  refreshWatchButton();
});

for (const tab of document.querySelectorAll('.tab')) {
  tab.addEventListener('click', () => switchView(tab.dataset.view));
}

init().catch((err) => {
  // Never leave a blank popup: surface anything unexpected.
  console.error(err);
  renderError('errServer', String(err && err.message ? err.message : err));
});
