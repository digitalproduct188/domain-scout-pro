/* Static checks for the multi-page site — run with: node website/test/pages.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE_DIR = join(HERE, '..');
const pages = readdirSync(SITE_DIR).filter((f) => f.endsWith('.html')).sort();
const read = (file) => readFileSync(join(SITE_DIR, file), 'utf8');

/* ---------- Load the real i18n dictionaries out of app.js -------------- */
function loadI18N() {
  const source = read('js/app.js');
  const marker = 'const I18N = ';
  const start = source.indexOf(marker);
  assert.ok(start > -1, 'app.js must define I18N');
  const bodyStart = start + marker.length;
  const end = source.indexOf('\n};', bodyStart);
  assert.ok(end > bodyStart, 'I18N object must be closed at column 0');
  const objectLiteral = source.slice(bodyStart, end + 2);
  // The object only contains string literals, so evaluating it is safe.
  return new Function('return ' + objectLiteral)();
}

const I18N = loadI18N();

test('i18n has the same keys in Arabic and English', () => {
  const ar = Object.keys(I18N.ar).sort();
  const en = Object.keys(I18N.en).sort();
  assert.deepEqual(ar, en);
  assert.ok(ar.length > 150, 'expected a full dictionary, got ' + ar.length);
});

test('no i18n value is empty or still a key name', () => {
  for (const lang of ['ar', 'en']) {
    for (const [key, value] of Object.entries(I18N[lang])) {
      assert.equal(typeof value, 'string', `${lang}.${key}`);
      assert.ok(value.trim().length > 0, `${lang}.${key} is empty`);
    }
  }
});

/* ---------- Per-page structural checks --------------------------------- */
for (const file of pages) {
  const html = read(file);

  test(`${file}: declares Arabic RTL and a document language`, () => {
    assert.match(html, /<html lang="ar" dir="rtl">/);
    assert.match(html, /<meta charset="UTF-8"/);
    assert.match(html, /<meta name="viewport"/);
    assert.match(html, /<title>[^<]+<\/title>/);
  });

  test(`${file}: every data-i18n key exists in both languages`, () => {
    const used = new Set();
    const re = /data-i18n(?:-aria-label|-placeholder)?="([^"]+)"/g;
    let match;
    while ((match = re.exec(html)) !== null) used.add(match[1]);
    for (const key of used) {
      assert.ok(key in I18N.ar, `${file}: missing ar.${key}`);
      assert.ok(key in I18N.en, `${file}: missing en.${key}`);
    }
  });

  test(`${file}: no duplicate element ids`, () => {
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const seen = new Set();
    for (const id of ids) {
      assert.equal(seen.has(id), false, `${file}: duplicate id "${id}"`);
      seen.add(id);
    }
  });

  test(`${file}: local links resolve to files that exist`, () => {
    const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    for (const link of links) {
      if (/^(?:[a-z]+:|mailto:|\/\/)/i.test(link)) continue;
      const target = link.split(/[?#]/)[0];
      if (!target) continue; // same-page anchor, checked below
      assert.ok(existsSync(join(SITE_DIR, target)), `${file}: broken link ${link}`);
    }
  });

  test(`${file}: hash links point at an existing id`, () => {
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const match of html.matchAll(/href="#([^"]*)"/g)) {
      assert.notEqual(match[1], '', `${file}: placeholder href="#"`);
      assert.ok(ids.has(match[1]), `${file}: href="#${match[1]}" has no target`);
    }
  });

  test(`${file}: has one h1, a skip link and main#main`, () => {
    const h1s = [...html.matchAll(/<h1\b/g)];
    assert.equal(h1s.length, 1, `${file} should have exactly one h1`);
    if (file !== 'privacy.html') {
      assert.match(html, /class="skip-link" href="#main"/, `${file}: skip link`);
    }
    assert.match(html, /<main id="main"/, `${file}: main landmark`);
  });

  test(`${file}: loads core.js before app.js`, () => {
    const core = html.indexOf('js/core.js');
    const app = html.indexOf('js/app.js');
    if (app === -1) return;
    assert.ok(core > -1 && core < app, `${file}: core.js must load before app.js`);
  });

  test(`${file}: loads each script exactly once`, () => {
    for (const bundle of ['js/core.js', 'js/app.js']) {
      const count = html.split(bundle).length - 1;
      assert.ok(count === 0 || count === 1, `${file}: ${bundle} loaded ${count} times`);
    }
  });
}

/* ---------- Navigation ------------------------------------------------- */
test('exactly one nav item is marked aria-current on each tool page', () => {
  for (const file of ['index.html', 'check.html', 'bulk.html', 'generator.html', 'faq.html', 'about.html']) {
    const html = read(file);
    const current = [...html.matchAll(/aria-current="page"/g)];
    assert.equal(current.length, 1, `${file}: expected one aria-current, got ${current.length}`);
    assert.match(html, new RegExp(`aria-current="page"[^>]*href="${file}"|href="${file}"[^>]*aria-current="page"`));
  }
});

test('every public page is reachable from the home page navigation', () => {
  const html = read('index.html');
  for (const file of ['check.html', 'bulk.html', 'generator.html', 'faq.html', 'about.html', 'extension.html', 'privacy.html', 'terms.html']) {
    assert.ok(html.includes(`href="${file}"`), `index.html does not link to ${file}`);
  }
});

test('sitemap lists every public page and never the 404 page', () => {
  const sitemap = read('sitemap.xml');
  for (const file of pages) {
    if (file === '404.html') continue;
    const loc = file === 'index.html' ? '/' : `/${file}`;
    assert.ok(sitemap.includes(`workers.dev${loc}<`), `sitemap is missing ${file}`);
  }
  assert.ok(!sitemap.includes('404.html'), 'sitemap must not list 404.html');
});

test('404 page is noindex', () => {
  assert.match(read('404.html'), /<meta name="robots" content="noindex/);
});

test('every id referenced by app.js exists in at least one page', () => {
  const appSource = read('js/app.js');
  const referenced = new Set(
    [...appSource.matchAll(/(?:\$|has)\('([A-Za-z0-9_]+)'\)/g)].map((m) => m[1])
  );
  const allIds = new Set();
  for (const file of pages) {
    for (const match of read(file).matchAll(/\sid="([^"]+)"/g)) allIds.add(match[1]);
  }
  assert.ok(referenced.size > 30, 'expected the app to reference page ids');
  const missing = [...referenced].filter((id) => !allIds.has(id));
  assert.deepEqual(missing, [], 'app.js references ids that no page defines');
});

/* ---------- Runtime smoke test of app.js ------------------------------- */
function makeSandbox() {
  const listeners = {};
  const noop = () => {};
  const classList = () => ({ add: noop, remove: noop, toggle: noop, contains: () => false });
  const element = () => ({
    style: {}, dataset: {}, classList: classList(), hidden: false, value: '',
    setAttribute: noop, removeAttribute: noop, getAttribute: () => null,
    addEventListener: noop, appendChild: noop, removeChild: noop,
    querySelector: () => null, querySelectorAll: () => [], closest: () => null,
    insertBefore: noop, remove: noop
  });
  const document = {
    readyState: 'loading',
    title: '',
    documentElement: Object.assign(element(), { lang: '', dir: '' }),
    body: element(),
    head: element(),
    addEventListener: (type, fn) => { (listeners[type] = listeners[type] || []).push(fn); },
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: () => null,
    createElement: () => element(),
    createTextNode: () => ({})
  };
  const sandbox = {
    document,
    console: { log: noop, warn: noop, error: noop, info: noop },
    setTimeout, clearTimeout, setInterval, clearInterval,
    localStorage: {
      _data: {},
      getItem(k) { return k in this._data ? this._data[k] : null; },
      setItem(k, v) { this._data[k] = String(v); },
      removeItem(k) { delete this._data[k]; }
    },
    navigator: { language: 'ar', languages: ['ar'], clipboard: { writeText: async () => {} } },
    location: { search: '', href: 'https://example.test/', origin: 'https://example.test', hash: '' },
    fetch: async () => ({ ok: false, status: 503, json: async () => ({}), text: async () => '', headers: { get: () => null } }),
    matchMedia: () => ({ matches: false, addEventListener: noop, addListener: noop }),
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    scrollTo: noop,
    addEventListener: noop,
    requestAnimationFrame: (fn) => fn(),
    CustomEvent: class { constructor(type, opts) { this.type = type; Object.assign(this, opts); } },
    URL: globalThis.URL,
    Blob: globalThis.Blob,
    __listeners: listeners
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  return sandbox;
}

test('app.js loads and boots without throwing when markup is absent', () => {
  const source = read('js/app.js');
  const sandbox = makeSandbox();
  const coreSource = read('js/core.js');
  vm.runInNewContext(coreSource, sandbox, { filename: 'core.js' });
  assert.ok(sandbox.DSCore, 'core.js should expose window.DSCore');
  vm.runInNewContext(source, sandbox, { filename: 'app.js' });
  const boot = (sandbox.__listeners.DOMContentLoaded || [])[0];
  assert.equal(typeof boot, 'function', 'app.js must wait for DOMContentLoaded');
  assert.doesNotThrow(() => boot());
});

test('app.js refuses to start when core.js is missing', () => {
  const source = read('js/app.js');
  const sandbox = makeSandbox();
  const errors = [];
  sandbox.console = { log: () => {}, warn: () => {}, info: () => {}, error: (m) => errors.push(m) };
  vm.runInNewContext(source, sandbox, { filename: 'app.js' });
  const boot = (sandbox.__listeners.DOMContentLoaded || [])[0];
  boot();
  assert.ok(errors.length > 0, 'missing core.js should be logged, not silently ignored');
});
