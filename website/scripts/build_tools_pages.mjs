/* Build the four optional research pages and keep the shared nav/footer in
   sync across every static page. Run with:
     node website/scripts/build_tools_pages.mjs
   The generated HTML is committed; this script only runs when page markup
   or the shared chrome changes. */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://domain-scout-pro.digitalproduct188.workers.dev';
const read = (file) => readFileSync(join(SITE_DIR, file), 'utf8');
const write = (file, text) => writeFileSync(join(SITE_DIR, file), text);

const EXTRA_NAV = [
  '        <a class="nav-link" href="history.html" data-i18n="nav_history">سجل النطاق</a>',
  '        <a class="nav-link" href="pricing.html" data-i18n="nav_pricing">الأسعار والتوفر</a>',
  '        <a class="nav-link" href="trademark.html" data-i18n="nav_trademark">العلامات التجارية</a>',
  '        <a class="nav-link" href="expired.html" data-i18n="nav_expired">المنتهية والمعروضة</a>'
].join('\n');

const EXTRA_FOOTER = [
  '        <a href="history.html" data-i18n="nav_history">سجل النطاق</a>',
  '        <a href="pricing.html" data-i18n="nav_pricing">الأسعار والتوفر</a>',
  '        <a href="trademark.html" data-i18n="nav_trademark">العلامات التجارية</a>',
  '        <a href="expired.html" data-i18n="nav_expired">المنتهية والمعروضة</a>'
].join('\n');

const INDEX_CARDS = `
          <a class="tool-hub-card reveal" href="history.html">
            <span class="feature-icon gold"><svg class="icon"><use href="#i-clock"/></svg></span>
            <h3 data-i18n="tool_history_title">سجل النطاق والأرشيف</h3>
            <p data-i18n="tool_history_desc">متى سُجّل النطاق، أول وآخر لقطة في أرشيف الويب، وأقدم شهادة TLS — بمصدرها.</p>
            <span class="tool-open"><span data-i18n="tool_open">افتح الأداة</span><svg class="icon"><use href="#i-arrow"/></svg></span>
          </a>
          <a class="tool-hub-card reveal" href="pricing.html">
            <span class="feature-icon blue"><svg class="icon"><use href="#i-tag"/></svg></span>
            <h3 data-i18n="tool_pricing_title">أسعار الامتدادات والتوفر</h3>
            <p data-i18n="tool_pricing_desc">أسعار تسجيل وتجديد ونقل من Porkbun، وفحص توفر يفرّق بين الدليل والتقدير.</p>
            <span class="tool-open"><span data-i18n="tool_open">افتح الأداة</span><svg class="icon"><use href="#i-arrow"/></svg></span>
          </a>
          <a class="tool-hub-card reveal" href="trademark.html">
            <span class="feature-icon purple"><svg class="icon"><use href="#i-shield"/></svg></span>
            <h3 data-i18n="tool_trademark_title">العلامات التجارية</h3>
            <p data-i18n="tool_trademark_desc">بحث في USPTO قبل حجز اسم، مع رابط بحث عام وتنبيه قانوني واضح.</p>
            <span class="tool-open"><span data-i18n="tool_open">افتح الأداة</span><svg class="icon"><use href="#i-arrow"/></svg></span>
          </a>
          <a class="tool-hub-card reveal" href="expired.html">
            <span class="feature-icon teal"><svg class="icon"><use href="#i-bolt"/></svg></span>
            <h3 data-i18n="tool_expired_title">المنتهية والمعروضة</h3>
            <p data-i18n="tool_expired_desc">قوائم closeout والسوق الثانوي من Porkbun كما وردت، بسعرها ومصدرها ووقتها.</p>
            <span class="tool-open"><span data-i18n="tool_open">افتح الأداة</span><svg class="icon"><use href="#i-arrow"/></svg></span>
          </a>`;

/* ---------- 1. Shared nav + footer ------------------------------------- */
for (const file of readdirSync(SITE_DIR).filter((name) => name.endsWith('.html'))) {
  let html = read(file);
  if (!html.includes('href="history.html"')) {
    html = html.replace(
      /(\n[ \t]*<a class="nav-link" href="generator\.html"[^\n]*<\/a>)/,
      (match) => match + '\n' + EXTRA_NAV
    );
  }
  if (!html.includes('<a href="history.html"')) {
    html = html.replace(
      /(\n[ \t]*<a href="generator\.html"[^\n]*<\/a>)/,
      (match) => match + '\n' + EXTRA_FOOTER
    );
  }
  write(file, html);
}

/* ---------- 2. Home page tool hub -------------------------------------- */
let index = read('index.html');
if (!index.includes('href="history.html"') || index.includes('class="tool-hub"')) {
  const hub = index.indexOf('class="tool-hub"');
  const gen = index.indexOf('href="generator.html"', hub);
  if (hub > -1 && gen > -1 && !index.slice(hub, gen).includes('href="history.html"')) {
    const close = index.indexOf('</a>', gen) + 4;
    index = index.slice(0, close) + INDEX_CARDS + index.slice(close);
    index = index.replace(
      '<span class="section-kicker" data-i18n="home_tools_kicker">ثلاث أدوات</span>',
      '<span class="section-kicker" data-i18n="home_tools_kicker">أدوات البحث</span>'
    );
    write('index.html', index);
  }
}

/* ---------- 3. New pages ---------------------------------------------- */
const check = read('check.html');
const iconLine = check.match(/\n[ \t]*<link rel="icon"[^\n]*/)[0];
const faviconFonts = check.match(
  /\n[ \t]*<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com"[\s\S]*?<script src="js\/app\.js" defer><\/script>/
)[0];
const SPRITE = check.match(/  <svg class="svg-sprite"[\s\S]*?<\/svg>/)[0];
const HEADER = check.match(/  <header class="site-header">[\s\S]*?<\/header>/)[0];
const FOOTER = check.match(/  <footer class="site-footer">[\s\S]*?<\/footer>/)[0];

function hero(kickerKey, titleKey, subKey) {
  return `    <section class="page-hero">
      <div class="container">
        <span class="section-kicker live-kicker"><span class="pulse-dot"></span><span data-i18n="${kickerKey}">أرشيف</span></span>
        <h1 data-i18n="${titleKey}">أداة</h1>
        <p data-i18n="${subKey}">وصف</p>
        <div class="eyebrow-pill"><span class="pulse-dot"></span><span id="apiStatus" data-i18n="api_checking">جارٍ التحقق من الخادم…</span></div>
      </div>
    </section>`;
}

function skeleton(id) {
  return `      <div class="skeleton-card" id="${id}" hidden aria-live="polite" role="status">
        <div class="sk sk-line w40"></div><div class="sk sk-line w70"></div>
        <div class="sk-grid"><div class="sk sk-box"></div><div class="sk sk-box"></div><div class="sk sk-box"></div></div>
        <div class="sk sk-line w90"></div>
      </div>`;
}

const HISTORY_BODY = `${hero('history_kicker', 'history_title', 'history_sub')}
    <section class="section" aria-labelledby="historyTitle">
      <div class="container">
        <h2 id="historyTitle" class="sr-only" data-i18n="history_title">سجل النطاق والأرشيف</h2>
        <div class="tool-card reveal">
          <form class="tool-form" id="historyForm" novalidate>
            <label for="historyInput" class="input-label" data-i18n="history_input_label">اسم النطاق</label>
            <div class="input-row">
              <div class="input-with-icon"><svg class="icon"><use href="#i-clock"/></svg><input id="historyInput" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="example.com" data-i18n-placeholder="history_placeholder" /></div>
              <button class="btn btn-primary btn-lg" type="submit" id="historyBtn"><svg class="icon"><use href="#i-search"/></svg><span data-i18n="history_btn">اعرض السجل</span></button>
            </div>
            <div class="tool-options"><span class="tool-hint"><svg class="icon"><use href="#i-info"/></svg><span data-i18n="history_note">مصادر عامة فقط.</span></span></div>
          </form>
${skeleton('historySkeleton')}
          <div class="alert alert-error" id="historyError" role="alert" hidden></div>
          <div class="notice warn" id="historyNotConfigured" role="note" hidden><svg class="icon"><use href="#i-alert"/></svg><div><strong data-i18n="feature_off_title">غير مهيأة</strong> — <span data-i18n="history_not_configured">ميزة السجل غير مهيأة على الخادم.</span></div></div>
          <p class="caveat" id="historyEmpty" hidden data-i18n="history_empty">لا سجل عام.</p>
          <div class="result-card" id="historyResult" hidden aria-live="polite">
            <div class="result-head">
              <div class="result-title-wrap"><span class="result-label" data-i18n="history_result_label">النطاق</span><h3 id="historyDomain">—</h3></div>
              <span class="status-badge" id="historyFound">—</span>
            </div>
            <div class="result-details">
              <div class="detail-grid">
                <div class="detail"><span data-i18n="history_registrar">المسجّل</span><strong id="historyRegistrar">—</strong></div>
                <div class="detail"><span data-i18n="history_created">تاريخ التسجيل</span><strong id="historyCreated">—</strong></div>
                <div class="detail"><span data-i18n="history_expires">تاريخ الانتهاء</span><strong id="historyExpires">—</strong></div>
                <div class="detail"><span data-i18n="history_updated">آخر تحديث</span><strong id="historyUpdated">—</strong></div>
                <div class="detail detail-wide"><span data-i18n="history_statuses">حالات السجل</span><strong id="historyStatuses">—</strong></div>
              </div>
              <div class="history-block">
                <h4 data-i18n="history_events">أحداث التسجيل</h4>
                <ol class="timeline" id="historyEvents"></ol>
              </div>
              <div class="feature-split">
                <div class="history-block">
                  <h4 data-i18n="history_archive">أرشيف الويب</h4>
                  <div class="detail-grid">
                    <div class="detail"><span data-i18n="archive_first">أول لقطة</span><strong id="historyFirstSnapshot">—</strong></div>
                    <div class="detail"><span data-i18n="archive_last">آخر لقطة</span><strong id="historyLastSnapshot">—</strong></div>
                  </div>
                </div>
                <div class="history-block">
                  <h4 data-i18n="history_certs">شهادات TLS</h4>
                  <div class="detail-grid">
                    <div class="detail"><span data-i18n="history_cert_count">عدد الشهادات</span><strong id="historyCertCount">—</strong></div>
                    <div class="detail"><span data-i18n="cert_first">أقدم شهادة</span><strong id="historyCertFirst">—</strong></div>
                    <div class="detail"><span data-i18n="cert_last">أحدث شهادة</span><strong id="historyCertLast">—</strong></div>
                  </div>
                  <p class="caveat" data-i18n="cert_scope">يشمل النطاق والنطاقات الفرعية.</p>
                </div>
              </div>
              <div class="res-meta">
                <span class="res-sources"><span data-i18n="res_sources_label">المصادر</span><span id="historySources"></span></span>
                <span class="checked-row"><svg class="icon"><use href="#i-clock"/></svg><span data-i18n="res_label_checked">آخر فحص</span><span id="historyCheckedAt">—</span></span>
              </div>
              <p class="caveat" id="historyPartial" hidden></p>
              <p class="caveat" data-i18n="history_caveat">التواريخ كما وردت من الأرشيف العام.</p>
            </div>
          </div>
        </div>
        <div class="notice" role="note"><svg class="icon"><use href="#i-info"/></svg><div><strong data-i18n="feature_note_title">حدود واضحة</strong> — <span data-i18n="history_note">مصادر عامة فقط.</span></div></div>
      </div>
    </section>`;

const PRICING_BODY = `${hero('pricing_kicker', 'pricing_title', 'pricing_sub')}
    <section class="section" aria-labelledby="pricingTitle">
      <div class="container">
        <h2 id="pricingTitle" class="sr-only" data-i18n="pricing_title">أسعار الامتدادات والتوفر</h2>
        <div class="notice warn" id="pricingNotConfigured" role="note" hidden><svg class="icon"><use href="#i-alert"/></svg><div><strong data-i18n="feature_off_title">غير مهيأة</strong> — <span data-i18n="pricing_not_configured">ميزة الأسعار غير مهيأة على الخادم.</span></div></div>
        <div class="tool-card reveal">
          <form class="tool-form" id="pricingForm" novalidate>
            <label for="pricingTlds" class="input-label" data-i18n="pricing_input_label">الامتدادات (مفصولة بفواصل أو all)</label>
            <div class="input-row">
              <div class="input-with-icon"><svg class="icon"><use href="#i-tag"/></svg><input id="pricingTlds" type="text" autocomplete="off" spellcheck="false" placeholder="com, io, ai" data-i18n-placeholder="pricing_placeholder" /></div>
              <button class="btn btn-primary btn-lg" type="submit" id="pricingBtn"><svg class="icon"><use href="#i-search"/></svg><span data-i18n="pricing_btn">اعرض الأسعار</span></button>
            </div>
          </form>
${skeleton('pricingSkeleton')}
          <div class="alert alert-error" id="pricingError" role="alert" hidden></div>
          <p class="caveat" id="pricingMeta"></p>
          <div class="table-wrap" id="pricingTableWrap" hidden>
            <table class="result-table">
              <thead><tr><th data-i18n="pricing_tld">الامتداد</th><th data-i18n="pricing_reg">التسجيل</th><th data-i18n="pricing_renew">التجديد</th><th data-i18n="pricing_transfer">النقل</th></tr></thead>
              <tbody id="pricingBody"></tbody>
            </table>
          </div>
          <p class="table-empty" id="pricingEmpty" hidden data-i18n="pricing_empty">لا توجد أسعار.</p>
        </div>

        <div class="tool-card reveal" style="margin-top:22px">
          <h2 class="result-label" data-i18n="avail_title">فحص توفر بطبقتين</h2>
          <p class="caveat" data-i18n="avail_sub">RDAP أولاً، ثم المسجّل عند توفره.</p>
          <form class="tool-form" id="availForm" novalidate>
            <label for="availInput" class="input-label" data-i18n="avail_input_label">اسم النطاق</label>
            <div class="input-row">
              <div class="input-with-icon"><svg class="icon"><use href="#i-globe"/></svg><input id="availInput" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="example.com" data-i18n-placeholder="avail_placeholder" /></div>
              <button class="btn btn-primary btn-lg" type="submit" id="availBtn"><svg class="icon"><use href="#i-target"/></svg><span data-i18n="avail_btn">افحص التوفر</span></button>
            </div>
          </form>
${skeleton('availSkeleton')}
          <div class="alert alert-error" id="availError" role="alert" hidden></div>
          <div class="result-card" id="availResult" hidden aria-live="polite">
            <div class="result-head">
              <div class="result-title-wrap"><span class="result-label" data-i18n="avail_verdict">الحكم</span><h3 id="availDomain">—</h3></div>
              <span class="status-badge" id="availVerdict">—</span>
            </div>
            <div class="result-details">
              <div class="detail-grid">
                <div class="detail"><span data-i18n="avail_confidence">الثقة</span><strong id="availConfidence">—</strong></div>
                <div class="detail"><span data-i18n="avail_rdap">دليل RDAP</span><strong id="availRdap">—</strong></div>
                <div class="detail"><span data-i18n="avail_registrar">تأكيد المسجّل</span><strong id="availRegistrar">—</strong></div>
                <div class="detail"><span data-i18n="avail_price">السعر المعروض</span><strong class="gold" id="availPrice">—</strong></div>
                <div class="detail detail-wide"><span data-i18n="avail_explanation_label">الشرح</span><strong id="availExplanation">—</strong></div>
              </div>
              <div class="res-meta">
                <span class="res-sources"><span data-i18n="res_sources_label">المصادر</span><span id="availSources"></span></span>
                <span class="checked-row"><svg class="icon"><use href="#i-clock"/></svg><span data-i18n="res_label_checked">آخر فحص</span><span id="availCheckedAt">—</span></span>
              </div>
              <p class="caveat" data-i18n="avail_note">لا نعتبر غياب RDAP دليلاً على التوفر.</p>
            </div>
          </div>
        </div>
        <div class="notice" role="note"><svg class="icon"><use href="#i-info"/></svg><div><strong data-i18n="feature_note_title">حدود واضحة</strong> — <span data-i18n="pricing_note">الأسعار من Porkbun.</span></div></div>
        <p class="caveat" data-i18n="pricing_disclaimer">الأسعار قد تختلف عند الدفع.</p>
      </div>
    </section>`;

const TRADEMARK_BODY = `${hero('tm_kicker', 'tm_title', 'tm_sub')}
    <section class="section" aria-labelledby="tmTitle">
      <div class="container">
        <h2 id="tmTitle" class="sr-only" data-i18n="tm_title">فحص العلامات التجارية</h2>
        <div class="notice warn" id="tmNotConfigured" role="note" hidden><svg class="icon"><use href="#i-alert"/></svg><div><strong data-i18n="feature_off_title">غير مهيأة</strong> — <span data-i18n="tm_not_configured">البحث الآلي غير مهيأ.</span></div></div>
        <div class="tool-card reveal">
          <form class="tool-form" id="tmForm" novalidate>
            <label for="tmInput" class="input-label" data-i18n="tm_input_label">الاسم أو الكلمة</label>
            <div class="input-row">
              <div class="input-with-icon"><svg class="icon"><use href="#i-shield"/></svg><input id="tmInput" type="text" autocomplete="off" spellcheck="false" placeholder="brandname" data-i18n-placeholder="tm_placeholder" /></div>
              <button class="btn btn-primary btn-lg" type="submit" id="tmBtn"><svg class="icon"><use href="#i-search"/></svg><span data-i18n="tm_btn">ابحث في USPTO</span></button>
            </div>
            <div class="tool-options">
              <span class="tool-hint"><svg class="icon"><use href="#i-external"/></svg><span data-i18n="tm_hint">يفتح البحث العام في تبويب جديد.</span></span>
              <a class="mini-btn" id="tmSearchLink" href="https://tmsearch.uspto.gov/search/search-information" target="_blank" rel="noopener noreferrer"><span data-i18n="tm_open_search">افتح بحث USPTO العام</span></a>
            </div>
          </form>
${skeleton('tmSkeleton')}
          <div class="alert alert-error" id="tmError" role="alert" hidden></div>
          <div class="result-card" id="tmResult" hidden aria-live="polite">
            <div class="result-head">
              <div class="result-title-wrap"><span class="result-label" data-i18n="tm_query">البحث</span><h3 id="tmQuery">—</h3></div>
              <span class="source-pill" id="tmSource">USPTO</span>
            </div>
            <p class="caveat" id="tmCount"></p>
            <div class="table-wrap" id="tmTableWrap" hidden>
              <table class="result-table">
                <thead><tr><th data-i18n="tm_wordmark">العلامة</th><th data-i18n="tm_serial">رقم الطلب</th><th data-i18n="tm_reg">رقم التسجيل</th><th data-i18n="tm_status">الحالة</th><th data-i18n="tm_owner">المالك</th><th data-i18n="tm_classes">الفئات</th><th data-i18n="tm_filed">تاريخ الإيداع</th></tr></thead>
                <tbody id="tmBody"></tbody>
              </table>
            </div>
            <p class="table-empty" id="tmEmpty" hidden data-i18n="tm_empty">لا نتائج معروضة.</p>
            <div class="res-meta"><span class="checked-row"><svg class="icon"><use href="#i-clock"/></svg><span data-i18n="res_label_checked">آخر فحص</span><span id="tmCheckedAt">—</span></span></div>
          </div>
        </div>
        <div class="notice warn" role="note"><svg class="icon"><use href="#i-alert"/></svg><div><strong data-i18n="tm_notice">بحث أمريكي فقط.</strong> <span data-i18n="tm_legal">ليس استشارة قانونية.</span></div></div>
      </div>
    </section>`;

const EXPIRED_BODY = `${hero('exp_kicker', 'exp_title', 'exp_sub')}
    <section class="section" aria-labelledby="expiredTitle">
      <div class="container">
        <h2 id="expiredTitle" class="sr-only" data-i18n="exp_title">النطاقات المنتهية والمعروضة</h2>
        <div class="notice warn" id="expiredNotConfigured" role="note" hidden><svg class="icon"><use href="#i-alert"/></svg><div><strong data-i18n="feature_off_title">غير مهيأة</strong> — <span data-i18n="exp_not_configured">تتطلب مفاتيح Porkbun.</span></div></div>
        <div class="tool-card reveal">
          <form class="tool-form" id="expiredForm" novalidate>
            <label for="expiredInput" class="input-label" data-i18n="exp_input_label">كلمة أو اسم (اختياري للتصفح)</label>
            <div class="input-row">
              <div class="input-with-icon"><svg class="icon"><use href="#i-bolt"/></svg><input id="expiredInput" type="text" autocomplete="off" spellcheck="false" placeholder="tech" data-i18n-placeholder="exp_placeholder" /></div>
              <select class="input-label" id="expiredSource" aria-label="المصدر" data-i18n-aria-label="exp_source">
                <option value="both" data-i18n="exp_both">الاثنان</option>
                <option value="closeout" data-i18n="exp_closeout">closeout</option>
                <option value="aftermarket" data-i18n="exp_aftermarket">السوق الثانوي</option>
              </select>
              <button class="btn btn-primary btn-lg" type="submit" id="expiredBtn"><svg class="icon"><use href="#i-search"/></svg><span data-i18n="exp_btn">اعرض القوائم</span></button>
            </div>
            <div class="tool-options"><span class="tool-hint"><svg class="icon"><use href="#i-info"/></svg><span data-i18n="exp_hint">بدون كلمة نعرض closeout فقط.</span></span></div>
          </form>
${skeleton('expiredSkeleton')}
          <div class="alert alert-error" id="expiredError" role="alert" hidden></div>
          <p class="caveat" id="expiredMeta"></p>
          <div class="listing-grid" id="expiredList"></div>
          <p class="table-empty" id="expiredEmpty" hidden data-i18n="exp_empty">لا قوائم مطابقة.</p>
          <div class="res-meta">
            <span class="res-sources"><span data-i18n="exp_sources">المصادر</span><span id="expiredSources"></span></span>
            <span class="checked-row"><svg class="icon"><use href="#i-clock"/></svg><span data-i18n="res_label_checked">آخر فحص</span><span id="expiredCheckedAt">—</span></span>
          </div>
        </div>
        <div class="notice" role="note"><svg class="icon"><use href="#i-info"/></svg><div><strong data-i18n="feature_note_title">حدود واضحة</strong> — <span data-i18n="exp_notice">القوائم قد تُسحب.</span></div></div>
      </div>
    </section>`;

const PAGES = [
  {
    file: 'history.html',
    title: 'سجل النطاق والأرشيف — DomainScout Pro',
    desc: 'تاريخ تسجيل النطاق وأول وآخر لقطة في أرشيف الويب وأقدم شهادة TLS، مع مصدر كل تاريخ ووقت جمعه.',
    titleKey: 'history_page_title',
    descKey: 'history_page_desc',
    body: HISTORY_BODY
  },
  {
    file: 'pricing.html',
    title: 'أسعار الامتدادات والتوفر — DomainScout Pro',
    desc: 'أسعار التسجيل والتجديد والنقل لأشهر الامتدادات من Porkbun، وفحص توفر بطبقتين مع تمييز المؤكد من التقديري.',
    titleKey: 'pricing_page_title',
    descKey: 'pricing_page_desc',
    body: PRICING_BODY
  },
  {
    file: 'trademark.html',
    title: 'فحص العلامات التجارية — DomainScout Pro',
    desc: 'بحث في علامات USPTO الأمريكية قبل تسجيل اسم نطاق، مع رابط بحث عام وتنبيه أنه ليس استشارة قانونية.',
    titleKey: 'tm_page_title',
    descKey: 'tm_page_desc',
    body: TRADEMARK_BODY
  },
  {
    file: 'expired.html',
    title: 'النطاقات المنتهية والمعروضة — DomainScout Pro',
    desc: 'قوائم closeout والنطاقات المعروضة للبيع من Porkbun، مع المصدر والسعر كما وردا ووقت الجلب.',
    titleKey: 'exp_page_title',
    descKey: 'exp_page_desc',
    body: EXPIRED_BODY
  }
];

for (const page of PAGES) {
  const header = HEADER
    .replace(/\s+aria-current="page"/g, '')
    .replace(`href="${page.file}"`, `href="${page.file}" aria-current="page"`);
  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#070e1d" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <title>${page.title}</title>
  <meta name="description" content="${page.desc}" />
  <link rel="canonical" href="${SITE}/${page.file}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="DomainScout Pro" />
  <meta property="og:title" content="${page.title}" />
  <meta property="og:description" content="${page.desc}" />
  <meta property="og:url" content="${SITE}/${page.file}" />
  <meta property="og:image" content="${SITE}/img/og-image.png" />
  <meta property="og:locale" content="ar_AR" />
  <meta property="og:locale:alternate" content="en_US" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${page.title}" />
  <meta name="twitter:description" content="${page.desc}" />
  <meta name="twitter:image" content="${SITE}/img/og-image.png" />
${iconLine.trim()}
${faviconFonts.trim()}
</head>
<body dir="rtl" lang="ar" data-theme="dark" data-page-title="${page.titleKey}" data-page-desc="${page.descKey}">
  <a class="skip-link" href="#main" data-i18n="skip_to_content">تخطَّ إلى المحتوى</a>
${SPRITE}

${header}
  <main id="main">
${page.body}
  </main>

${FOOTER}

  <div class="toast-root" id="toastRoot" aria-live="polite" aria-atomic="true"></div>
</body>
</html>
`;
  write(page.file, html);
}

console.log('built', PAGES.map((page) => page.file).join(', '));
