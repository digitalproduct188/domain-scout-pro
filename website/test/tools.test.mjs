/* Runtime checks for the four optional research pages.
   Run with: node website/test/tools.test.mjs
   A tiny DOM is built from the real page markup so the real app.js code
   (renderers, form handlers, 503 handling) is exercised without a browser. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE_DIR = join(HERE, '..');
const read = (file) => readFileSync(join(SITE_DIR, file), 'utf8');
const CORE = read('js/core.js');
const APP = read('js/app.js');

function makeElement(id, hidden) {
  const listeners = {};
  const element = {
    id,
    hidden: Boolean(hidden),
    value: '',
    textContent: '',
    innerHTML: '',
    href: '',
    className: '',
    dataset: {},
    style: {},
    classList: {
      add() {}, remove() {}, toggle() {}, contains() { return false; }
    },
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
    removeEventListener() {},
    setAttribute(name, value) { element[name] = value; },
    removeAttribute(name) { delete element[name]; },
    getAttribute() { return null; },
    appendChild() {}, append() {}, remove() {}, insertBefore() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; }
  };
  element.__listeners = listeners;
  return element;
}

function loadPage(file, responses) {
  const html = read(file);
  const marker = '<body ';
  const bodyTag = html.slice(html.indexOf(marker), html.indexOf('>', html.indexOf(marker)) + 1);
  const bodyDataset = {};
  for (const match of bodyTag.matchAll(/data-([a-z-]+)="([^"]*)"/g)) {
    bodyDataset[match[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = match[2];
  }

  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  const hiddenIds = new Set(
    [...html.matchAll(/<[^>]*\sid="([^"]+)"[^>]*>/g)]
      .filter((match) => /\shidden(?:\s|>|=)/.test(match[0]))
      .map((match) => match[1])
  );
  const elements = {};
  for (const id of ids) elements[id] = makeElement(id, hiddenIds.has(id));

  const documentElement = makeElement('html', false);
  const document = {
    readyState: 'loading',
    title: '',
    documentElement,
    body: Object.assign(makeElement('body', false), { dataset: bodyDataset }),
    head: makeElement('head', false),
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getElementById(id) { return elements[id] || null; },
    createElement() { return makeElement('', false); },
    createElementNS() { return makeElement('', false); },
    createTextNode() { return {}; }
  };
  const listeners = {};

  const sandbox = {
    document,
    console: { log() {}, warn() {}, error() {}, info() {} },
    localStorage: {
      _data: {},
      getItem(key) { return key in this._data ? this._data[key] : null; },
      setItem(key, value) { this._data[key] = String(value); },
      removeItem(key) { delete this._data[key]; }
    },
    navigator: { language: 'ar', languages: ['ar'], clipboard: { writeText: async () => {} } },
    location: { search: '', href: 'https://example.test/', origin: 'https://example.test', hash: '' },
    fetch: async (url) => {
      const path = String(url).replace(/^.*\/api\/v1/, '').split('?')[0];
      const entry = responses[path] || { status: 200, data: { status: 'ok' } };
      return {
        ok: entry.status < 400,
        status: entry.status,
        json: async () => entry.data
      };
    },
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    scrollTo() {},
    addEventListener() {},
    requestAnimationFrame: (fn) => fn(),
    CustomEvent: class { constructor(type, opts) { this.type = type; Object.assign(this, opts); } },
    AbortController,
    URL,
    URLSearchParams,
    setTimeout, clearTimeout, setInterval, clearInterval,
    encodeURIComponent, decodeURIComponent,
    __listeners: listeners
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  vm.runInNewContext(CORE, sandbox, { filename: 'core.js' });
  vm.runInNewContext(APP, sandbox, { filename: 'app.js' });
  const boot = (listeners.DOMContentLoaded || [])[0];
  assert.equal(typeof boot, 'function', `${file}: app.js must wait for DOMContentLoaded`);
  boot();

  const submit = (id) => {
    const fn = (elements[id].__listeners.submit || [])[0];
    assert.equal(typeof fn, 'function', `${file}: ${id} must have a submit handler`);
    fn({ preventDefault() {} });
  };
  return { elements, submit, document };
}

async function waitFor(predicate, label) {
  for (let i = 0; i < 200; i += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error(`timed out waiting for ${label}`);
}

const HISTORY = {
  domain: 'example.com', found: true, registrar: 'Example Registrar',
  created: '1995-08-14', expires: '2027-08-13', updated: '', statuses: ['ok'],
  events: [{ date: '1995-08-14', action: 'registration' }],
  archive: { first_snapshot: '2002-01-20', last_snapshot: '2026-12-01', source: 'Wayback' },
  certificates: { count: 7, first_seen: '2010-01-01', last_seen: '2026-01-01' },
  sources: [{ name: 'RDAP (rdap.org)', status: 'ok', detail: '' }],
  partial: true, checked_at: '2026-12-08T00:00:00Z', disclaimer: 'x'
};

test('history page renders real response fields and partial-source notice', async () => {
  const { elements, submit } = loadPage('history.html', { '/history': { status: 200, data: HISTORY } });
  elements.historyInput.value = 'example.com';
  submit('historyForm');
  await waitFor(() => elements.historyResult.hidden === false, 'history result');
  assert.equal(elements.historyRegistrar.textContent, 'Example Registrar');
  assert.equal(elements.historyCreated.textContent.length > 0, true);
  assert.match(elements.historyEvents.innerHTML, /تسجيل/);
  assert.match(elements.historySources.innerHTML, /RDAP/);
  assert.equal(elements.historyPartial.hidden, false);
  assert.equal(elements.historyEmpty.hidden, true);
});

const PRICING = {
  tlds: [{ tld: 'com', registration: 11.81, renewal: 11.81, transfer: 11.81 }],
  count: 1, available_count: 812, source: 'Porkbun public pricing API',
  fetched_at: '2026-12-08T00:00:00Z', cached: true, disclaimer: 'x'
};

const AVAILABILITY = {
  domain: 'example.com', verdict: 'registered', confidence: 'high',
  rdap: { status: 'registered' },
  registrar: { checked: false, configured: false, available: null },
  checked_at: '2026-12-08T00:00:00Z',
  sources: [{ name: 'RDAP', status: 'ok' }]
};

test('pricing page loads prices on boot and renders the verdict layer', async () => {
  const { elements, submit } = loadPage('pricing.html', {
    '/pricing': { status: 200, data: PRICING },
    '/availability': { status: 200, data: AVAILABILITY }
  });
  await waitFor(() => elements.pricingBody.innerHTML.includes('$11.81'), 'pricing rows');
  assert.match(elements.pricingBody.innerHTML, /\.com/);
  assert.match(elements.pricingMeta.textContent, /Porkbun/);
  assert.match(elements.pricingMeta.textContent, /من الكاش/);
  assert.equal(elements.pricingTableWrap.hidden, false);

  elements.availInput.value = 'example.com';
  submit('availForm');
  await waitFor(() => elements.availResult.hidden === false, 'availability result');
  assert.equal(elements.availVerdict.textContent, 'محجوز');
  assert.equal(elements.availConfidence.textContent, 'عالية');
  assert.equal(elements.availRegistrar.textContent, 'لم يُفحص (الطبقة غير مهيأة)');
});

test('trademark page renders hits from a configured response', async () => {
  const { elements, submit } = loadPage('trademark.html', {
    '/trademark': {
      status: 200,
      data: {
        query: 'nike', count: 1, total: 1, source: 'USPTO Open Data Portal',
        fetched_at: '2026-12-08T00:00:00Z', notice: 'x',
        hits: [{ wordmark: 'NIKE', serial_number: '123', registration_number: '456', status: 'LIVE', owner: 'Nike Inc.', class_codes: '25', filing_date: '1990-01-01' }]
      }
    }
  });
  elements.tmInput.value = 'nike';
  submit('tmForm');
  await waitFor(() => elements.tmBody.innerHTML.includes('NIKE'), 'trademark rows');
  assert.equal(elements.tmResult.hidden, false);
  assert.equal(elements.tmTableWrap.hidden, false);
  assert.match(elements.tmSource.textContent, /USPTO/);
  assert.match(elements.tmSearchLink.href, /tmsearch\.uspto\.gov/);
});

test('trademark page shows the not-configured notice on 503', async () => {
  const { elements, submit } = loadPage('trademark.html', {
    '/trademark': { status: 503, data: { detail: 'not configured' } }
  });
  elements.tmInput.value = 'nike';
  submit('tmForm');
  await waitFor(() => elements.tmNotConfigured.hidden === false, 'trademark 503 notice');
  assert.equal(elements.tmResult.hidden, true);
  assert.equal(elements.tmError.hidden, true);
});

test('expired page handles both 503 and live listings', async () => {
  const responses = { '/expired': { status: 503, data: { detail: 'not configured' } } };
  const { elements, submit } = loadPage('expired.html', responses);
  submit('expiredForm');
  await waitFor(() => elements.expiredNotConfigured.hidden === false, 'expired 503 notice');
  assert.equal(elements.expiredList.innerHTML, '');

  responses['/expired'] = {
    status: 200,
    data: {
      query: '', count: 1, fetched_at: '2026-12-08T00:00:00Z', cached: false,
      sources: [{ name: 'Porkbun closeout', status: 'ok' }],
      items: [{ domain: 'example.com', kind: 'closeout', price: '$11.00', source: 'Porkbun closeout', url: 'https://porkbun.com/checkout/search?q=example.com' }]
    }
  };
  submit('expiredForm');
  await waitFor(() => elements.expiredList.innerHTML.includes('example.com'), 'expired listings');
  assert.match(elements.expiredList.innerHTML, /\$11\.00/);
  assert.equal(elements.expiredEmpty.hidden, true);
  assert.match(elements.expiredSources.innerHTML, /closeout/);
});
