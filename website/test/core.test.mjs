/* Unit tests for website/js/core.js — run with: node --test website/test/ */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const core = require('../js/core.js');

test('normalizeDomain strips scheme, path, port, www and case', () => {
  assert.equal(core.normalizeDomain('  Example.COM '), 'example.com');
  assert.equal(core.normalizeDomain('https://www.Example.com/path?x=1#top'), 'example.com');
  assert.equal(core.normalizeDomain('http://example.com:8080/'), 'example.com');
  assert.equal(core.normalizeDomain('//cdn.example.com/a'), 'cdn.example.com');
  assert.equal(core.normalizeDomain('info@example.com'), 'example.com');
  assert.equal(core.normalizeDomain('example.com.'), 'example.com');
  assert.equal(core.normalizeDomain(''), '');
  assert.equal(core.normalizeDomain(null), '');
});

test('isValidDomain accepts real domains and subdomains', () => {
  for (const value of [
    'example.com',
    'sub.example.co.uk',
    'a-b.example.io',
    'xn--mgbh0fb.xn--kgbechtv',
    'EXAMPLE.COM',
    '  https://www.example.dev/any/path  '
  ]) {
    assert.equal(core.isValidDomain(value), true, value);
  }
});

test('isValidDomain rejects malformed input', () => {
  for (const value of [
    '',
    'localhost',
    'example',
    '-bad.com',
    'bad-.com',
    'bad..com',
    '.com',
    'example.c',
    'example.123',
    'exa mple.com',
    'a'.repeat(64) + '.com',
    Array(130).fill('abcd').join('.') + '.com'
  ]) {
    assert.equal(core.isValidDomain(value), false, value);
  }
});

test('isValidDomain enforces the 253 character limit', () => {
  const long = Array(60).fill('abcdefghij').join('.') + '.com'; // > 253
  assert.ok(long.length > 253);
  assert.equal(core.isValidDomain(long), false);
});

test('parseBulkInput splits on lines, commas and spaces (incl. Arabic)', () => {
  const report = core.parseBulkInput('a.com, b.io\nc.dev;d.net،e.org');
  assert.deepEqual(report.domains, ['a.com', 'b.io', 'c.dev', 'd.net', 'e.org']);
  assert.equal(report.total, 5);
  assert.equal(report.duplicates, 0);
  assert.equal(report.invalid, 0);
  assert.equal(report.truncated, 0);
});

test('parseBulkInput reports duplicates and invalid entries honestly', () => {
  const report = core.parseBulkInput('example.com\nEXAMPLE.com\nhttps://www.example.com/x\nnot-a-domain\n- bad\nfoo.bar');
  assert.deepEqual(report.domains, ['example.com', 'foo.bar']);
  assert.equal(report.duplicates, 2, 'case/www/path variants are duplicates');
  assert.equal(report.invalid, 0, 'no dotted token here is malformed');
  assert.ok(report.empty >= 1, 'plain words without a dot are not domains');

  const malformed = core.parseBulkInput('-bad.com bad-.com a..b.com');
  assert.equal(malformed.domains.length, 0);
  assert.ok(malformed.invalid >= 2, malformed);
});

test('parseBulkInput extracts domains from URLs and emails without inventing any', () => {
  const report = core.parseBulkInput('see https://sub.example.com/a?b=1 and mail info@other.io');
  assert.deepEqual(report.domains.sort(), ['other.io', 'sub.example.com']);
});

test('parseBulkInput truncates above the limit and counts the excess', () => {
  const text = Array.from({ length: 12 }, (_, i) => `d${i}.com`).join('\n');
  const report = core.parseBulkInput(text, 10);
  assert.equal(report.domains.length, 10);
  assert.equal(report.truncated, 2);
  assert.equal(report.limit, 10);
});

test('parseBulkInput defaults to the 200 domain cap', () => {
  const text = Array.from({ length: 210 }, (_, i) => `d${i}.com`).join(' ');
  const report = core.parseBulkInput(text);
  assert.equal(report.limit, 200);
  assert.equal(report.domains.length, 200);
  assert.equal(report.truncated, 10);
});

test('statusSlug normalizes API statuses and falls back to unknown', () => {
  assert.equal(core.statusSlug('Available'), 'available');
  assert.equal(core.statusSlug('For Sale'), 'for-sale');
  assert.equal(core.statusSlug('for_sale'), 'for-sale');
  assert.equal(core.statusSlug('Developed'), 'developed');
  assert.equal(core.statusSlug('Unknown'), 'unknown');
  assert.equal(core.statusSlug('something else'), 'unknown');
  assert.equal(core.statusSlug(null), 'unknown');
});

test('csvCell quotes and escapes values', () => {
  assert.equal(core.csvCell('plain'), '"plain"');
  assert.equal(core.csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(core.csvCell('a,b'), '"a,b"');
  assert.equal(core.csvCell(null), '""');
  assert.equal(core.csvCell(42), '"42"');
});

test('buildCsv writes a header and one CRLF row per record', () => {
  const csv = core.buildCsv(
    [
      { domain: 'a.com', score: 70 },
      { domain: 'b.com', score: 10 }
    ],
    ['domain', 'score']
  );
  const lines = csv.split('\r\n');
  assert.deepEqual(lines, ['"domain","score"', '"a.com","70"', '"b.com","10"']);
  assert.equal(core.buildCsv([], ['domain']), '"domain"');
});

test('buildCsv keeps formula-like cells quoted, not executable', () => {
  const csv = core.buildCsv([{ domain: '=HYPERLINK("x")' }], ['domain']);
  assert.ok(csv.includes('"=HYPERLINK(""x"")"'));
});

test('confidenceKey only passes known values through', () => {
  assert.equal(core.confidenceKey('High'), 'high');
  assert.equal(core.confidenceKey('medium'), 'medium');
  assert.equal(core.confidenceKey('LOW'), 'low');
  assert.equal(core.confidenceKey('unknown'), '');
  assert.equal(core.confidenceKey(null), '');
});

test('formatDate and formatDateTime never invent a date', () => {
  assert.equal(core.formatDate('', 'ar'), '—');
  assert.equal(core.formatDate('—', 'en'), '—');
  assert.equal(core.formatDate('not-a-date', 'en'), 'not-a-date');
  assert.equal(core.formatDateTime('', 'ar'), '—');
  assert.equal(core.formatDateTime(null, 'en'), '—');
  const iso = '2026-12-07T09:30:00Z';
  assert.notEqual(core.formatDateTime(iso, 'en'), '—');
  assert.match(core.formatDateTime(iso, 'en'), /2026/);
});
