/* ================================================================
   DomainScout Pro — pure helpers shared by the UI and the tests.
   No DOM access in this file: it runs in the browser (window.DSCore)
   and in Node (module.exports) so the logic can be unit-tested.
   ================================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DSCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const BULK_LIMIT = 200;
  const MAX_DOMAIN_LENGTH = 253;
  const STATUS_KEYS = ['available', 'for_sale', 'parked', 'developed', 'expired', 'unknown', 'invalid'];
  const LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
  const TLD_RE = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/i;

  function normalizeDomain(raw) {
    let value = String(raw == null ? '' : raw).trim().toLowerCase();
    if (!value) return '';
    // Emails: keep the host part ("info@example.com" -> "example.com").
    if (value.includes('@')) value = value.slice(value.lastIndexOf('@') + 1);
    value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, ''); // scheme://
    value = value.replace(/^\/\//, '');
    value = value.split(/[/?#]/)[0]; // path, query, fragment
    value = value.replace(/:\d+$/, ''); // port
    value = value.replace(/^www\./, '');
    value = value.replace(/\.+$/, ''); // trailing dot(s)
    return value;
  }

  function isValidDomain(raw) {
    const domain = normalizeDomain(raw);
    if (!domain || domain.length > MAX_DOMAIN_LENGTH) return false;
    if (domain.includes('..')) return false;
    const labels = domain.split('.');
    if (labels.length < 2) return false;
    const tld = labels[labels.length - 1];
    if (!TLD_RE.test(tld)) return false;
    return labels.every((label) => LABEL_RE.test(label) && label.length <= 63);
  }

  function looksLikeDomainAttempt(token) {
    return /[a-z]/i.test(token) && /[.@]/.test(token);
  }

  /**
   * Parse a pasted list (new lines, commas, semicolons or spaces).
   * Returns the unique valid domains plus honest counts of what was
   * dropped: duplicates, malformed entries and entries over the limit.
   * It never invents domains and never silently discards input.
   */
  function parseBulkInput(text, limit) {
    const max = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : BULK_LIMIT;
    const tokens = String(text == null ? '' : text).split(/[\s,;،؛]+/).filter(Boolean);
    const domains = [];
    const seen = new Set();
    let duplicates = 0;
    let invalid = 0;
    let truncated = 0;
    let empty = 0;

    tokens.forEach((token) => {
      const cleaned = token.replace(/^[("'“”‘’<[]+|[)"'“”‘’>\]]+$/g, '');
      const candidate = normalizeDomain(cleaned);
      if (!candidate) { empty += 1; return; }
      if (!isValidDomain(candidate)) {
        if (looksLikeDomainAttempt(cleaned)) invalid += 1;
        else empty += 1;
        return;
      }
      if (seen.has(candidate)) { duplicates += 1; return; }
      seen.add(candidate);
      if (domains.length >= max) { truncated += 1; return; }
      domains.push(candidate);
    });

    return {
      domains,
      duplicates,
      invalid,
      truncated,
      empty,
      limit: max,
      total: tokens.length
    };
  }

  function statusSlug(status) {
    const key = String(status == null ? '' : status).toLowerCase().trim().replace(/\s+/g, '_');
    return STATUS_KEYS.includes(key) ? key.replace(/_/g, '-') : 'unknown';
  }

  function csvCell(value) {
    const text = value == null ? '' : String(value);
    return '"' + text.replace(/"/g, '""') + '"';
  }

  /** RFC-4180-ish CSV: every cell quoted, CRLF rows, no BOM (caller adds it). */
  function buildCsv(rows, columns) {
    const list = Array.isArray(rows) ? rows : [];
    const cols = Array.isArray(columns) && columns.length ? columns : Object.keys(list[0] || {});
    const header = cols.map(csvCell).join(',');
    const body = list.map((row) => cols.map((col) => csvCell(row && row[col])).join(',')).join('\r\n');
    return body ? header + '\r\n' + body : header;
  }

  function formatDate(value, lang) {
    if (!value || value === '—') return '—';
    const date = new Date(value);
    if (isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString(lang === 'ar' ? 'ar' : 'en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  }

  function formatDateTime(value, lang) {
    if (!value || value === '—') return '—';
    const date = new Date(value);
    if (isNaN(date.getTime())) return String(value);
    return date.toLocaleString(lang === 'ar' ? 'ar' : 'en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }

  function confidenceKey(confidence) {
    const key = String(confidence == null ? '' : confidence).toLowerCase().trim();
    return ['high', 'medium', 'low'].includes(key) ? key : '';
  }

  return {
    BULK_LIMIT,
    MAX_DOMAIN_LENGTH,
    normalizeDomain,
    isValidDomain,
    parseBulkInput,
    statusSlug,
    csvCell,
    buildCsv,
    formatDate,
    formatDateTime,
    confidenceKey
  };
});
