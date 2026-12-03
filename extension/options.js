/* Settings page controller. */

import { DEFAULT_SETTINGS, VERSION, PRIVACY_PAGE, SITE_URL } from './lib/config.js';
import { getSettings, saveSettings, clearCache } from './lib/storage.js';
import { ping, originPattern } from './lib/api.js';
import { applyI18n, resolveLang, t } from './lib/i18n.js';

const $ = (id) => document.getElementById(id);
let lang = 'en';

function normalizeBase(value) {
  let base = String(value || '').trim();
  if (!base) return DEFAULT_SETTINGS.apiBase;
  if (!/^https?:\/\//i.test(base)) base = 'https://' + base;
  base = base.replace(/\/+$/, '');
  if (!/\/api\/v\d+$/i.test(base) && !base.endsWith('/api')) base += '/api/v1';
  return base;
}

function setStatus(textKey, kind = '', vars) {
  const node = $('status');
  node.textContent = textKey ? t(lang, textKey, vars) : '';
  node.className = 'status' + (kind ? ' ' + kind : '');
}

async function fillForm() {
  const settings = await getSettings();
  $('apiBase').value = settings.apiBase;
  $('apiKey').value = settings.apiKey || '';
  $('lang').value = settings.lang || 'auto';
  lang = resolveLang(settings.lang);
  applyI18n(lang);
  $('version').textContent = VERSION;
}

async function ensureHostPermission(url) {
  const pattern = originPattern(url);
  if (!pattern) return false;
  // The default host is already granted through host_permissions.
  try {
    const defaultPattern = originPattern(DEFAULT_SETTINGS.apiBase);
    if (pattern === defaultPattern) return true;
    const has = await chrome.permissions.contains({ origins: [pattern] });
    if (has) return true;
    return await chrome.permissions.request({ origins: [pattern] });
  } catch {
    return false;
  }
}

$('save').addEventListener('click', async () => {
  const apiBase = normalizeBase($('apiBase').value);
  $('apiBase').value = apiBase;

  const granted = await ensureHostPermission(apiBase);
  if (!granted) {
    setStatus('permissionDenied', 'err');
    return;
  }
  await saveSettings({ apiBase, apiKey: $('apiKey').value.trim(), lang: $('lang').value });
  setStatus('saved', 'ok');
});

$('test').addEventListener('click', async () => {
  const apiBase = normalizeBase($('apiBase').value);
  $('apiBase').value = apiBase;
  const granted = await ensureHostPermission(apiBase);
  if (!granted) {
    setStatus('permissionDenied', 'err');
    return;
  }
  $('test').disabled = true;
  setStatus('testing');
  try {
    const res = await ping({ apiBase, apiKey: $('apiKey').value.trim() });
    if (res.ok) {
      const version = (res.payload && res.payload.version) || '?';
      setStatus('connOk', 'ok', { version });
    } else if (res.code === '404') {
      setStatus('err404', 'err');
    } else if (res.code === 'timeout') {
      setStatus('errTimeout', 'err');
    } else {
      setStatus('connFail', 'err');
    }
  } finally {
    $('test').disabled = false;
  }
});

$('reset').addEventListener('click', async () => {
  await saveSettings({ ...DEFAULT_SETTINGS });
  await clearCache();
  await fillForm();
  setStatus('saved', 'ok');
});

$('clearCache').addEventListener('click', async () => {
  await clearCache();
  setStatus('cacheCleared', 'ok');
});

$('lang').addEventListener('change', async () => {
  lang = resolveLang($('lang').value);
  applyI18n(lang);
  setStatus('');
});

$('privacy').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL(PRIVACY_PAGE) });
});

$('website').addEventListener('click', () => {
  chrome.tabs.create({ url: SITE_URL });
});

fillForm().catch((err) => {
  console.error(err);
  setStatus('errServer', 'err');
});
