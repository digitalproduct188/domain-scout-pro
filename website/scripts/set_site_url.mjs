#!/usr/bin/env node
/**
 * Rewrite the absolute site URLs (canonical, OpenGraph, JSON-LD, sitemap,
 * robots) to the host that actually serves the site.
 *
 * Cloudflare Pages: run `node website/scripts/set_site_url.mjs` as the build
 *                   command. Set the SITE_URL environment variable when the
 *                   project name (and therefore the *.pages.dev host) differs
 *                   from the default, or when a custom domain is attached.
 * GitHub Actions:   the workflow runs the same script with
 *                   SITE_URL=https://<owner>.github.io/<repo>.
 *
 * Usage:
 *   node website/scripts/set_site_url.mjs
 *   SITE_URL=https://example.com node website/scripts/set_site_url.mjs
 */

import { readFile, writeFile, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEBSITE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SITE_URL = 'https://domain-scout-pro.digitalproduct188.workers.dev';

/** Every host this project has been published under. */
const KNOWN_HOSTS = [
  'https://digitalproduct188.github.io/domain-scout-pro',
  'https://domain-scout-pro.digitalproduct188.workers.dev',
  'https://domain-scout-pro.pages.dev',
  'https://domainscoutpro.pages.dev',
  'https://example.com'
];

const siteUrl = (process.env.SITE_URL || DEFAULT_SITE_URL).trim().replace(/\/+$/, '');
if (!/^https?:\/\/[^/\s]+(\/[^\s]*)?$/.test(siteUrl)) {
  console.error(`set_site_url: invalid SITE_URL "${siteUrl}"`);
  process.exit(1);
}

const targets = ['sitemap.xml', 'robots.txt'];
for (const entry of await readdir(WEBSITE_DIR)) {
  if (entry.endsWith('.html')) targets.push(entry);
}

let changed = 0;
let replacements = 0;

for (const name of targets) {
  const file = join(WEBSITE_DIR, name);
  let text;
  try {
    text = await readFile(file, 'utf8');
  } catch {
    continue;
  }

  const before = text;
  for (const host of KNOWN_HOSTS) {
    if (host === siteUrl) continue;
    const parts = text.split(host);
    if (parts.length > 1) {
      replacements += parts.length - 1;
      text = parts.join(siteUrl);
    }
  }

  if (text !== before) {
    await writeFile(file, text, 'utf8');
    changed += 1;
  }
}

console.log(
  `set_site_url: ${siteUrl} (${changed} file${changed === 1 ? '' : 's'}, ${replacements} URL${replacements === 1 ? '' : 's'} rewritten)`
);
