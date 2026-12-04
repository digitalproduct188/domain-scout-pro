/**
 * End-to-end check against the *deployed* backend, using the extension's own
 * API client (same code path as the popup). Not part of CI: it needs network.
 *
 *   node test/live-api.mjs
 */

import { DEFAULT_API_BASE } from '../lib/config.js';
import { checkDomain, errorKeyFor, ping } from '../lib/api.js';

const settings = { apiBase: DEFAULT_API_BASE };
console.log('API:', DEFAULT_API_BASE);

const health = await ping(settings);
if (!health.ok) {
  console.error('FAIL health:', health.code, health.status || '');
  process.exit(1);
}
console.log('health ok:', health.payload.status, 'v' + health.payload.version);

const started = Date.now();
const res = await checkDomain(settings, 'example.com');
if (!res.ok) {
  console.error('FAIL check:', res.code, errorKeyFor(res), res.status || '');
  process.exit(1);
}

const d = res.payload || {};
const checks = [
  ['domain', d.domain === 'example.com'],
  ['status', typeof d.status === 'string' && d.status.length > 0],
  ['flip_score', Number.isFinite(d.flip_score) && d.flip_score >= 0 && d.flip_score <= 100],
  ['flip_tier', typeof d.flip_tier === 'string'],
  ['estimated_value', typeof d.estimated_value === 'string'],
];
const failed = checks.filter(([, ok]) => !ok).map(([name]) => name);
if (failed.length) {
  console.error('FAIL fields:', failed.join(', '), JSON.stringify(d).slice(0, 300));
  process.exit(1);
}

console.log(
  `check ok (${Date.now() - started} ms):`,
  d.domain,
  '|', d.status,
  '| score', d.flip_score,
  '|', d.flip_tier,
  '|', d.estimated_value
);
