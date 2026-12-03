#!/usr/bin/env node
/**
 * Headless DOM test harness for the popup.
 *
 * It loads the real popup.html + popup.js in Node (via linkedom) with mocked
 * chrome.* APIs and a mocked API server, then asserts what the user would see.
 *
 *   node test/node-harness.mjs
 *
 * Exit code 0 = all green.
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(HERE);

/* ------------------------------------------------------------------ setup */
async function loadLinkedom() {
  const candidates = [
    process.env.LINKEDOM_PATH,
    join(HERE, 'vendor', 'linkedom.mjs'),
    join(ROOT, '..', 'node_modules', 'linkedom', 'esm', 'index.js')
  ].filter(Boolean);
  for (const path of candidates) {
    if (existsSync(path)) return import(pathToFileURL(path).href);
  }
  throw new Error('linkedom not found — put it in test/vendor/linkedom.mjs or set LINKEDOM_PATH');
}

const { parseHTML } = await loadLinkedom();
const POPUP_HTML = readFileSync(join(ROOT, 'popup.html'), 'utf8');

const FIXTURE = {
  id: 'a1b2c3d4',
  domain: 'example.com',
  status: 'Developed',
  note: 'Live site (HTTP 200) — established brand, steady traffic.',
  http_code: '200',
  registrar: 'RESERVED-Internet Assigned Numbers Authority',
  expires: '2027-08-13',
  days_left: '253',
  flip_score: 78,
  flip_tier: 'Premium Gem',
  estimated_value: '$1,800 – $3,200',
  confidence: 'high',
  register_url: 'https://www.namecheap.com/domains/registration/results/?domain=example.com',
  market_url: 'https://sedo.com/search/?keyword=example.com',
  pitch: { subject: 'example.com could be yours', body: 'Hi, example.com is available for acquisition.' }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------- fake chrome */
function createChrome({ url = 'https://example.com/', watchlist = [], cache = null, settings = {} }) {
  const store = {
    ds_settings: { apiBase: 'https://domainscout-api.onrender.com/api/v1', apiKey: '', lang: 'auto', ...settings }
  };
  if (watchlist.length) store.ds_watchlist = watchlist;
  if (cache) store.ds_cache = { 'example.com': { at: Date.now(), result: cache } };

  const opened = [];
  const chrome = {
    store,
    opened,
    storage: {
      local: {
        get(keys, cb) {
          const list = Array.isArray(keys) ? keys : [keys];
          const out = {};
          for (const key of list) if (key in store) out[key] = store[key];
          setTimeout(() => cb && cb(out), 0);
        },
        set(items, cb) {
          Object.assign(store, items);
          setTimeout(() => cb && cb(), 0);
        }
      }
    },
    tabs: {
      query: async () => [{ id: 1, url }],
      create: (opts) => { opened.push(opts && opts.url); }
    },
    runtime: { openOptionsPage() {}, getURL: (p) => 'chrome-extension://test/' + p },
    permissions: { contains: async () => true, request: async () => true },
    i18n: { getMessage: () => '' }
  };
  return chrome;
}

function fakeFetch(mode) {
  return async (url) => {
    const target = String(url);
    if (mode === 'offline') throw new TypeError('Failed to fetch');
    const delay = mode === 'slow' ? 8000 : 40;
    await sleep(delay);
    if (target.includes('/health')) {
      return { ok: true, status: 200, headers: { get: () => null }, text: async () => JSON.stringify({ status: 'ok', version: '2.1.0' }) };
    }
    if (mode === 'error') {
      return { ok: false, status: 500, headers: { get: () => null }, text: async () => JSON.stringify({ detail: 'boom' }) };
    }
    if (mode === 'quota') {
      return { ok: false, status: 429, headers: { get: () => null }, text: async () => JSON.stringify({ detail: 'quota' }) };
    }
    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      text: async () => JSON.stringify(FIXTURE)
    };
  };
}

/* ---------------------------------------------------------------- helpers */
let importCounter = 0;

async function boot(caseDef) {
  const { document, window } = parseHTML(POPUP_HTML);
  const chrome = createChrome(caseDef);

  globalThis.window = window;
  globalThis.document = document;
  globalThis.chrome = chrome;
  globalThis.fetch = fakeFetch(caseDef.mode || 'ok');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    writable: true,
    value: {
      language: caseDef.lang === 'ar' ? 'ar-SA' : 'en-US',
      clipboard: { writeText: async (text) => { globalThis.__clipboard = text; } }
    }
  });
  globalThis.getComputedStyle = () => ({ backgroundImage: '' });
  globalThis.console.error = () => {};
  globalThis.console.warn = () => {};

  importCounter += 1;
  const href = pathToFileURL(join(ROOT, 'popup.js')).href + '?case=' + importCounter;
  await import(href);
  await settle(document);
  return { document, chrome };
}

async function settle(doc, timeout = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const loading = doc.getElementById('state-loading');
    const visible = ['state-result', 'state-error', 'state-empty', 'state-watchlist'].some((id) => {
      const el = doc.getElementById(id);
      return el && el.hidden === false;
    });
    if (loading && loading.hidden === true && visible) return;
    await sleep(20);
  }
  throw new Error('timeout: popup did not render');
}

const txt = (doc, id) => (doc.getElementById(id).textContent || '').trim();

/* ------------------------------------------------------------------- cases */
const results = [];

function record(name, failures) {
  results.push({ name, pass: failures.length === 0, failures });
  const mark = failures.length === 0 ? 'PASS' : 'FAIL';
  console.log(`${mark}  ${name}`);
  for (const f of failures) console.log(`      ${f}`);
}

function expectAll(checks) {
  const failures = [];
  for (const [label, fn] of Object.entries(checks)) {
    let actual;
    try {
      actual = fn();
    } catch (err) {
      actual = 'threw: ' + err.message;
    }
    if (actual !== true) failures.push(`${label} → ${JSON.stringify(actual)}`);
  }
  return failures;
}

async function caseEN() {
  const { document: d } = await boot({ mode: 'ok' });
  record('EN — successful analysis renders every field', expectAll({
    'result visible': () => d.getElementById('state-result').hidden === false,
    'domain shown': () => txt(d, 'current-domain') === 'example.com',
    'score 78': () => txt(d, 'score-value') === '78',
    'ring variable': () => d.getElementById('score-ring').style.getPropertyValue('--score') === '78',
    'status Developed': () => txt(d, 'status-badge') === 'Developed',
    'status class': () => d.getElementById('status-badge').classList.contains('dev'),
    'tier': () => txt(d, 'tier') === 'Premium Gem',
    'value': () => d.getElementById('est-value').hidden === false && txt(d, 'est-value').includes('1,800'),
    'registrar': () => txt(d, 'm-registrar').includes('Internet Assigned'),
    'days left': () => txt(d, 'm-days') === '253',
    'confidence': () => txt(d, 'm-confidence') === 'high',
    'register btn': () => d.getElementById('btn-register').hidden === false,
    'pitch btn': () => d.getElementById('btn-pitch').hidden === false,
    'watch btn': () => txt(d, 'btn-watch') === 'Add to watchlist',
    'dir ltr': () => d.documentElement.dir === 'ltr',
    'cached note hidden': () => d.getElementById('cached-note').hidden === true
  }));
}

async function caseAR() {
  const { document: d } = await boot({ mode: 'ok', lang: 'ar' });
  record('AR — full RTL translation', expectAll({
    'dir rtl': () => d.documentElement.dir === 'rtl',
    'lang ar': () => d.documentElement.lang === 'ar',
    'status translated': () => txt(d, 'status-badge') === 'مطوّر',
    'watch translated': () => txt(d, 'btn-watch') === 'أضف إلى المراقبة',
    'registrar label': () => d.querySelector('[data-i18n="registrar"]').textContent === 'المسجّل',
    'tab translated': () => d.querySelector('.tab').textContent.trim() === 'التحليل',
    'register translated': () => txt(d, 'btn-register') === 'تسجيل النطاق'
  }));
}

async function caseError() {
  const { document: d } = await boot({ mode: 'error' });
  record('Server error 500 is explained', expectAll({
    'error visible': () => d.getElementById('state-error').hidden === false,
    'code in title': () => txt(d, 'error-title').includes('(500)'),
    'detail http 500': () => txt(d, 'error-detail') === 'HTTP 500',
    'retry visible': () => d.getElementById('btn-error-retry').hidden === false
  }));
}

async function caseQuota() {
  const { document: d } = await boot({ mode: 'quota' });
  record('Quota 429 shows upgrade hint', expectAll({
    'error visible': () => d.getElementById('state-error').hidden === false,
    'mentions quota': () => txt(d, 'error-title').toLowerCase().includes('quota')
  }));
}

async function caseOffline() {
  const { document: d } = await boot({ mode: 'offline' });
  record('Offline without cache shows network error', expectAll({
    'error visible': () => d.getElementById('state-error').hidden === false,
    'mentions network': () => txt(d, 'error-title').toLowerCase().includes('network')
  }));
}

async function caseOfflineCache() {
  const { document: d } = await boot({ mode: 'offline', cache: FIXTURE });
  record('Offline with cache falls back to saved result', expectAll({
    'result visible': () => d.getElementById('state-result').hidden === false,
    'cached note': () => d.getElementById('cached-note').hidden === false,
    'score kept': () => txt(d, 'score-value') === '78'
  }));
}

async function caseRestricted() {
  const { document: d } = await boot({ mode: 'ok', url: 'chrome://extensions' });
  record('Restricted chrome:// page is explained', expectAll({
    'empty visible': () => d.getElementById('state-empty').hidden === false,
    'mentions chrome': () => txt(d, 'empty-sub').includes('chrome://'),
    'refresh hidden': () => d.getElementById('btn-refresh').hidden === true
  }));
}

async function caseWatchlist() {
  const { document: d } = await boot({
    mode: 'ok',
    watchlist: [
      { domain: 'example.com', score: 78, status: 'Developed' },
      { domain: 'aiforbusiness.io', score: 86, status: 'Available' },
      { domain: 'quietcoffee.com', score: 54, status: 'For Sale' }
    ]
  });
  const failures = expectAll({
    'counter 3': () => txt(d, 'watch-count') === '3'
  });
  d.querySelector('[data-view="watchlist"]').click();
  await sleep(60);
  failures.push(...expectAll({
    'three rows': () => d.querySelectorAll('.watch-item').length === 3,
    'scores listed': () => [...d.querySelectorAll('.watch-score')].map((n) => n.textContent).join(',') === '78,86,54',
    'empty hint hidden': () => d.getElementById('watch-empty').hidden === true
  }));
  d.querySelector('.watch-del').click();
  await sleep(60);
  failures.push(...expectAll({
    'delete leaves 2': () => d.querySelectorAll('.watch-item').length === 2,
    'counter 2': () => txt(d, 'watch-count') === '2'
  }));
  record('Watchlist renders, lists and deletes', failures);
}

async function caseToggleWatch() {
  const { document: d } = await boot({ mode: 'ok' });
  const failures = [];
  d.getElementById('btn-watch').click();
  await sleep(60);
  failures.push(...expectAll({
    'added label': () => txt(d, 'btn-watch') === 'Remove from watchlist',
    'counter 1': () => txt(d, 'watch-count') === '1'
  }));
  d.getElementById('btn-watch').click();
  await sleep(60);
  failures.push(...expectAll({
    'removed label': () => txt(d, 'btn-watch') === 'Add to watchlist',
    'counter 0': () => txt(d, 'watch-count') === '0'
  }));
  record('Add / remove watch toggles state', failures);
}

async function casePitch() {
  const { document: d } = await boot({ mode: 'ok' });
  d.getElementById('btn-pitch').click();
  await sleep(60);
  record('Copy sales pitch writes to clipboard', expectAll({
    'clipboard filled': () => (globalThis.__clipboard || '').includes('example.com'),
    'button feedback': () => txt(d, 'btn-pitch') === 'Copied to clipboard'
  }));
}

async function caseSlow() {
  const { document: d } = await boot({ mode: 'slow' });
  record('Slow API shows the waking-up hint', expectAll({
    'waking hint': () => txt(d, 'loading-sub').toLowerCase().includes('waking'),
    'eventually rendered': () => d.getElementById('state-result').hidden === false
  }));
}

async function caseRegisterUrl() {
  const { document: d, chrome } = await boot({ mode: 'ok' });
  d.getElementById('btn-register').click();
  await sleep(30);
  record('Affiliate buttons open the returned URL', expectAll({
    'tab opened': () => chrome.opened[0] === FIXTURE.register_url
  }));
}

/* -------------------------------------------------------------------- run */
const cases = [
  caseEN, caseAR, caseError, caseQuota, caseOffline, caseOfflineCache,
  caseRestricted, caseWatchlist, caseToggleWatch, casePitch, caseSlow, caseRegisterUrl
];

for (const fn of cases) {
  try {
    await fn();
  } catch (err) {
    record(fn.name + ' (crashed)', ['crashed: ' + err.message]);
  }
}

const passed = results.filter((r) => r.pass).length;
const summary = `${passed}/${results.length} passed`;
console.log(`\n${summary}`);
writeFileSync(join(HERE, 'last-node-report.json'), JSON.stringify({ summary, results }, null, 2));
process.exit(passed === results.length ? 0 : 1);
