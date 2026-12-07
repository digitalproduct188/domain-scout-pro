/* End-to-end-ish flows for the three tools, with a tiny fake DOM.
   Run with: node website/test/flows.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, '..');
const read = (file) => readFileSync(join(SITE, file), 'utf8');

/* ---------- Minimal DOM ------------------------------------------------ */
function makeClassList() {
  const set = new Set();
  return {
    add: (...names) => names.forEach((n) => set.add(n)),
    remove: (...names) => names.forEach((n) => set.delete(n)),
    toggle: (name, force) => {
      const on = force === undefined ? !set.has(name) : !!force;
      if (on) set.add(name); else set.delete(name);
      return on;
    },
    contains: (name) => set.has(name),
    get value() { return [...set].join(' '); }
  };
}

function makeElement(id, tag = 'div') {
  const handlers = {};
  return {
    id,
    tagName: tag.toUpperCase(),
    hidden: false,
    value: '',
    checked: false,
    textContent: '',
    innerHTML: '',
    disabled: false,
    title: '',
    dataset: {},
    style: {},
    classList: makeClassList(),
    attributes: {},
    children: [],
    handlers,
    addEventListener(type, fn) { (handlers[type] = handlers[type] || []).push(fn); },
    removeEventListener() {},
    setAttribute(name, value) { this.attributes[name] = String(value); },
    getAttribute(name) { return name in this.attributes ? this.attributes[name] : null; },
    removeAttribute(name) { delete this.attributes[name]; },
    append(...nodes) { this.children.push(...nodes); },
    appendChild(child) { this.children.push(child); return child; },
    removeChild(child) { this.children = this.children.filter((c) => c !== child); },
    insertBefore(child) { this.children.push(child); return child; },
    remove() {},
    click() { (handlers.click || []).forEach((fn) => fn({ preventDefault() {}, target: this })); },
    focus() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    fire(type, event = {}) {
      (handlers[type] || []).forEach((fn) => fn({ preventDefault() {}, target: this, ...event }));
    }
  };
}

function buildSandbox(htmlFile, fetchImpl) {
  const html = read(htmlFile);
  const registry = new Map();
  const idRe = /<(\w+)([^>]*?)\sid="([^"]+)"([^>]*)>/g;
  let match;
  while ((match = idRe.exec(html)) !== null) {
    const [, tag, , id, tail] = match;
    const el = makeElement(id, tag);
    if (/\bchecked\b/.test(tail)) el.checked = true;
    if (/\bhidden\b/.test(tail)) el.hidden = true;
    if (/\bdisabled\b/.test(tail)) el.disabled = true;
    registry.set(id, el);
  }
  const origin = 'https://example.test';
  const meta = makeElement('meta-desc', 'meta');
  const bodyDataset = {
    pageTitle: /data-page-title="([^"]+)"/.exec(html)?.[1],
    pageDesc: /data-page-desc="([^"]+)"/.exec(html)?.[1]
  };

  const document = {
    title: '',
    readyState: 'loading',
    body: Object.assign(makeElement('body', 'body'), { dataset: bodyDataset }),
    documentElement: Object.assign(makeElement('html', 'html'), { lang: 'ar', dir: 'rtl' }),
    head: makeElement('head', 'head'),
    addEventListener(type, fn) { (this._h = this._h || {}); (this._h[type] = this._h[type] || []).push(fn); },
    getElementById: (id) => registry.get(id) || null,
    querySelector(sel) {
      if (sel === 'meta[name="description"]') return meta;
      if (sel.startsWith('#')) return registry.get(sel.slice(1)) || null;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === '#genTldChips input:checked') return [1, 2, 3].map((n) => ({ value: ['com', 'io', 'ai'][n - 1] }));
      return [];
    },
    createElement: (tag) => makeElement('created-' + tag, tag),
    createElementNS: (ns, tag) => makeElement('created-' + tag, tag),
    createTextNode: () => ({}),
    execCommand: () => true
  };

  const location = { search: '', href: origin + '/', origin, hash: '' };
  const sandbox = {
    document,
    location,
    console: { log() {}, warn() {}, error() {}, info() {} },
    setTimeout, clearTimeout, setInterval, clearInterval,
    AbortController,
    URL,
    URLSearchParams,
    Blob,
    localStorage: {
      _d: {},
      getItem(k) { return k in this._d ? this._d[k] : null; },
      setItem(k, v) { this._d[k] = String(v); },
      removeItem(k) { delete this._d[k]; }
    },
    navigator: { language: 'ar', languages: ['ar'], clipboard: { writeText: async () => {} } },
    fetch: (url, opts) => fetchImpl(String(url), opts),
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    requestAnimationFrame: (fn) => fn(),
    scrollTo() {},
    addEventListener() {},
    CustomEvent: class { constructor(type, init) { this.type = type; Object.assign(this, init); } }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.isSecureContext = true;

  vm.runInNewContext(read('js/core.js'), sandbox, { filename: 'core.js' });
  vm.runInNewContext(read('js/app.js'), sandbox, { filename: 'app.js' });
  const boot = (document._h.DOMContentLoaded || [])[0];
  boot();
  return { sandbox, registry, document, location };
}

const CHECK_RESULT = {
  id: 'abc123', domain: 'example.com', status: 'For Sale', note: 'Listed for sale',
  http_code: '200', title: 'Example', registrar: 'Namecheap, Inc.', created: '2010-05-01',
  expires: '2027-05-01', days_left: '150', redirect_to: '', emails: 'info@example.com',
  tlds_taken: ['.com', '.net'], flip_score: 82, flip_tier: 'Premium Gem',
  estimated_value: '$1,200 - $2,500', confidence: 'high',
  register_url: 'https://www.namecheap.com/domains/registration/results/?domain=example.com',
  market_url: 'https://www.sedo.com/domains-for-sale/?search=example.com',
  trademark_url: 'https://tmsearch.uspto.gov/search/search-information',
  pitch: { subject: 'example.com for sale', body: 'Body' },
  checked_at: '2026-12-07T09:30:00Z'
};

test('check page: success path renders the API result, not demo data', async () => {
  const { registry, location } = buildSandbox('check.html', async (url) => {
    if (url.endsWith('/health')) return { ok: true, status: 200, json: async () => ({ status: 'ok', version: '2.1.0' }) };
    if (url.endsWith('/check')) return { ok: true, status: 200, json: async () => CHECK_RESULT };
    throw new Error('unexpected ' + url);
  });

  registry.get('domainInput').value = 'EXAMPLE.com';
  registry.get('checkForm').fire('submit', { target: registry.get('checkForm') });
  // The response resolves asynchronously; let microtasks flush.
  await new Promise((resolve) => setTimeout(resolve, 1300));

  assert.equal(registry.get('resDomain').textContent, 'example.com');
  assert.equal(registry.get('resScoreValue').textContent, '82', 'counts up to the real score');
  assert.equal(registry.get('resRegistrar').textContent, 'Namecheap, Inc.');
  assert.equal(registry.get('resDemoNote').hidden, true, 'real data must not be labelled demo');
  assert.equal(registry.get('resultCard').hidden, false);
  assert.equal(registry.get('resultSkeleton').hidden, true);
  assert.equal(registry.get('affiliateRegister').hidden, false);
  assert.equal(registry.get('affiliateRegister').href, CHECK_RESULT.register_url);
  assert.equal(location.search, '');
});

test('check page: 429 shows an error and never falls back to demo data', async () => {
  const { registry } = buildSandbox('check.html', async (url) => {
    if (url.endsWith('/health')) return { ok: true, status: 200, json: async () => ({ status: 'ok' }) };
    return { ok: false, status: 429, json: async () => ({ detail: 'Daily quota exceeded' }) };
  });

  registry.get('domainInput').value = 'example.com';
  registry.get('checkForm').fire('submit', { target: registry.get('checkForm') });
  await new Promise((resolve) => setTimeout(resolve, 20));

  assert.equal(registry.get('checkError').hidden, false);
  assert.match(registry.get('checkError').textContent, /quota|حد|429/i);
  assert.equal(registry.get('resultCard').hidden, true);
  assert.equal(registry.get('resultSkeleton').hidden, true);
});

test('check page: network failure falls back to visibly labelled demo data', async () => {
  const { registry } = buildSandbox('check.html', async (url) => {
    if (url.endsWith('/health')) return { ok: true, status: 200, json: async () => ({ status: 'ok' }) };
    throw new Error('offline');
  });

  registry.get('domainInput').value = 'example.com';
  registry.get('checkForm').fire('submit', { target: registry.get('checkForm') });
  await new Promise((resolve) => setTimeout(resolve, 20));

  assert.equal(registry.get('resultCard').hidden, false);
  assert.equal(registry.get('resDemoNote').hidden, false, 'demo data must be labelled');
  assert.ok(registry.get('resDemoNote').textContent.length > 0);
  // Demo outbound links are real registrar search URLs, never "#".
  assert.match(registry.get('affiliateMarket').href, /^https:\/\//);
});

test('check page: rejects an invalid domain before calling the API', async () => {
  let calls = 0;
  const { registry } = buildSandbox('check.html', async () => {
    calls += 1;
    return { ok: true, status: 200, json: async () => ({ status: 'ok' }) };
  });
  registry.get('domainInput').value = '-not-a-domain';
  registry.get('checkForm').fire('submit', { target: registry.get('checkForm') });
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(calls, 1, 'only the health check may run');
  assert.equal(registry.get('resultCard').hidden, true);
});

test('bulk page: reports duplicates locally and renders the returned rows', async () => {
  const { registry } = buildSandbox('bulk.html', async (url) => {
    if (url.endsWith('/health')) return { ok: true, status: 200, json: async () => ({ status: 'ok' }) };
    return {
      ok: true,
      status: 200,
      json: async () => ({
        results: [
          { ...CHECK_RESULT, domain: 'a.com' },
          { ...CHECK_RESULT, domain: 'b.io', status: 'Available', flip_score: 40, registrar: '' }
        ],
        summary: { total: 2, available: 1, for_sale: 1, parked: 0, developed: 0, expired: 0, avg_score: 61 },
        duplicates_removed: 1,
        invalid_domains: ['-bad.com']
      })
    };
  });

  registry.get('bulkInput').value = 'a.com\na.com\nb.io\n-bad.com';
  registry.get('bulkForm').fire('submit', { target: registry.get('bulkForm') });
  await new Promise((resolve) => setTimeout(resolve, 20));

  assert.match(registry.get('bulkInputReport').textContent, /2/);
  assert.equal(registry.get('bulkTableWrap').hidden, false);
  assert.ok(registry.get('bulkTableBody').innerHTML.includes('a.com'));
  assert.ok(registry.get('bulkTableBody').innerHTML.includes('b.io'));
  assert.equal(registry.get('bulkTotal').textContent, '2');
  assert.equal(registry.get('bulkAvailable').textContent, '1');
  assert.equal(registry.get('bulkExportBtn').disabled, false);
  assert.equal(registry.get('bulkDemoNote').hidden, true);
});

test('bulk page: one API unit even with many domains (single request)', async () => {
  let posts = 0;
  const { registry } = buildSandbox('bulk.html', async (url, opts) => {
    if (url.endsWith('/health')) return { ok: true, status: 200, json: async () => ({ status: 'ok' }) };
    posts += 1;
    const body = JSON.parse(opts.body);
    assert.equal(body.domains.length, 5);
    return {
      ok: true, status: 200,
      json: async () => ({
        results: body.domains.map((domain) => ({ ...CHECK_RESULT, domain })),
        summary: { total: 5, available: 0, for_sale: 5, parked: 0, developed: 0, expired: 0, avg_score: 82 }
      })
    };
  });
  registry.get('bulkInput').value = 'a.com b.com c.com d.com e.com';
  registry.get('bulkForm').fire('submit', { target: registry.get('bulkForm') });
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(posts, 1);
});

test('generator page: renders copy + analyse actions and marks suggestions unverified', async () => {
  const { registry } = buildSandbox('generator.html', async (url) => {
    if (url.endsWith('/health')) return { ok: true, status: 200, json: async () => ({ status: 'ok' }) };
    return {
      ok: true, status: 200,
      json: async () => ({ suggestions: [{ domain: 'aitechly.com', score: 78, tier: 'Strong', available: null }], count: 1 })
    };
  });

  registry.get('genKeywords').value = 'ai, tech';
  registry.get('genStyle').value = 'brandable';
  registry.get('genForm').fire('submit', { target: registry.get('genForm') });
  await new Promise((resolve) => setTimeout(resolve, 20));

  const html = registry.get('genResults').innerHTML;
  assert.ok(html.includes('aitechly.com'));
  assert.ok(html.includes('data-copy-suggest'));
  assert.ok(html.includes('check.html?domain=aitechly.com'));
  assert.ok(!html.includes('available'), 'no availability claim in suggestions');
});
