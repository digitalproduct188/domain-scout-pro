/*
 * Mock chrome.* APIs so popup.html can be previewed and screenshot in a normal
 * browser (Chrome/Edge/Firefox) without installing the extension.
 * Not shipped: only used by test/preview.html.
 */
(function () {
  const params = new URLSearchParams(location.search);
  const tabUrl = params.get('url') || 'https://example.com/';
  const mode = params.get('mode') || 'ok';
  const uiLang = params.get('lang') || 'auto';
  const watched = params.get('watched') === '1';
  const withCache = params.get('cache') === '1';

  const store = {
    ds_settings: { apiBase: 'https://domainscout-api.onrender.com/api/v1', apiKey: '', lang: uiLang }
  };
  if (watched) {
    store.ds_watchlist = [
      { domain: 'example.com', added_at: new Date().toISOString(), score: 78, status: 'Developed' },
      { domain: 'aiforbusiness.io', added_at: new Date().toISOString(), score: 86, status: 'Available' },
      { domain: 'quietcoffee.com', added_at: new Date().toISOString(), score: 54, status: 'For Sale' }
    ];
  }

  window.chrome = {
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
      query(_query, cb) {
        const tabs = [{ id: 1, url: tabUrl, title: 'Preview tab' }];
        if (typeof cb === 'function') return setTimeout(() => cb(tabs), 0);
        return Promise.resolve(tabs);
      },
      create(opts) {
        console.log('[preview] would open:', opts && opts.url);
      }
    },
    runtime: {
      openOptionsPage() {
        location.href = 'preview-options.html';
      },
      getURL(path) {
        return path;
      }
    },
    permissions: {
      contains() { return Promise.resolve(true); },
      request() { return Promise.resolve(true); }
    },
    i18n: { getMessage() { return ''; } }
  };

  const fixture = {
    id: 'a1b2c3d4',
    domain: 'example.com',
    status: 'Developed',
    note: 'Live site (HTTP 200) — established brand, steady traffic.',
    http_code: '200',
    title: 'Example Domain',
    registrar: 'RESERVED-Internet Assigned Numbers Authority',
    created: '1995-08-14',
    expires: '2027-08-13',
    days_left: '253',
    redirect_to: '',
    emails: '',
    tlds_taken: ['.com', '.net', '.org'],
    flip_score: 78,
    flip_tier: 'Premium Gem',
    estimated_value: '$1,800 – $3,200',
    confidence: 'high',
    register_url: 'https://www.namecheap.com/domains/registration/results/?domain=example.com&aff=YOURTAG',
    market_url: 'https://sedo.com/search/?keyword=example.com&aff=YOURTAG',
    trademark_url: 'https://tmsearch.uspto.gov/search/search-information?q=example',
    pitch: {
      subject: 'example.com could be yours',
      body: 'Hi, example.com is available for acquisition. Strong brand fit and clean history — happy to share details.'
    },
    checked_at: new Date().toISOString()
  };

  if (withCache) {
    store.ds_cache = { 'example.com': { at: Date.now(), result: fixture } };
  }

  window.fetch = function (url, opts) {
    const target = String(url);
    const respond = (status, payload, delay) =>
      new Promise((resolve, reject) => {
        setTimeout(() => {
          if (mode === 'offline') return reject(new TypeError('Failed to fetch'));
          resolve({
            ok: status >= 200 && status < 300,
            status,
            headers: { get: () => null },
            text: async () => JSON.stringify(payload)
          });
        }, delay);
      });

    if (mode === 'offline') {
      return new Promise((_res, reject) => setTimeout(() => reject(new TypeError('Failed to fetch')), 400));
    }
    if (target.includes('/health')) {
      return respond(200, { status: 'ok', version: '2.1.0' }, 300);
    }
    if (mode === 'error') return respond(500, { detail: 'boom' }, 500);
    if (mode === 'quota') return respond(429, { detail: 'quota' }, 500);
    if (mode === 'slow') return respond(200, fixture, 8000);
    return respond(200, fixture, 600);
  };
})();
