/* Service worker: context menu + first-run defaults. No remote code, no eval. */

import { DEFAULT_SETTINGS } from './lib/config.js';
import { normalizeDomain, extractDomains } from './lib/api.js';
import { setPendingDomain } from './lib/storage.js';

const MENU_ID = 'ds-check-selection';
const MENU_PAGE = 'ds-check-page';

function createMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: chrome.i18n.getMessage('menuCheckSelection') || 'Analyze with DomainScout Pro',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: MENU_PAGE,
      title: chrome.i18n.getMessage('menuCheckPage') || 'Analyze this site with DomainScout Pro',
      contexts: ['page', 'link']
    });
  });
}

async function openAnalyzer(domain) {
  if (domain) await setPendingDomain(domain);
  try {
    // Chrome 127+ — opens the action popup programmatically.
    if (chrome.action && typeof chrome.action.openPopup === 'function') {
      await chrome.action.openPopup();
      return;
    }
  } catch {
    /* fall through */
  }
  // Older browsers: show the same UI in a small window. It reads the pending
  // domain first, so the analysis still targets the right site.
  await chrome.windows.create({
    url: chrome.runtime.getURL('popup.html'),
    type: 'popup',
    width: 420,
    height: 700
  });
}

chrome.runtime.onInstalled.addListener(async (details) => {
  createMenus();
  if (details.reason === 'install') {
    const stored = await chrome.storage.local.get(['ds_settings']);
    if (!stored.ds_settings) {
      await chrome.storage.local.set({ ds_settings: DEFAULT_SETTINGS });
    }
  }
});

chrome.runtime.onStartup.addListener(createMenus);

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === MENU_ID) {
    const domains = extractDomains(info.selectionText || '');
    const single = domains[0] || normalizeDomain(info.selectionText || '');
    if (single) return openAnalyzer(single);
    return;
  }
  if (info.menuItemId === MENU_PAGE && tab && tab.url) {
    try {
      const host = new URL(tab.url).hostname.replace(/^www\./, '');
      return openAnalyzer(normalizeDomain(host));
    } catch {
      /* ignore invalid URL */
    }
  }
});
