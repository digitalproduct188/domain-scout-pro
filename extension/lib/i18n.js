/* Offline i18n: every UI string in English + Arabic, with RTL handling. */

export const MESSAGES = {
  en: {
    appName: 'DomainScout Pro',
    tagline: 'Domain Analyzer',
    scanning: 'Analyzing domain…',
    waking: 'Waking up the server… this can take up to a minute.',
    checking: 'Analyzing…',
    result: 'Analysis',
    flipScore: 'Flip Score',
    tier: 'Tier',
    estValue: 'Estimated value',
    confidence: 'Confidence',
    registrar: 'Registrar',
    expires: 'Expires',
    daysLeft: 'Days left',
    httpCode: 'HTTP',
    checkedAt: 'Checked',
    status: 'Status',
    note: 'Note',
    addWatch: 'Add to watchlist',
    removeWatch: 'Remove from watchlist',
    openRegister: 'Register domain',
    openMarket: 'Buy on market',
    copyPitch: 'Copy sales pitch',
    copied: 'Copied to clipboard',
    refresh: 'Re-check',
    watchlist: 'Watchlist',
    watchlistEmpty: 'No domains yet. Analyze a domain and add it.',
    settings: 'Settings',
    openSettings: 'Settings',
    language: 'Language',
    langAuto: 'Auto (browser)',
    langAr: 'العربية',
    langEn: 'English',
    apiBase: 'API base URL',
    apiKey: 'API key (optional)',
    apiKeyHint: 'Only needed if your server requires one.',
    save: 'Save',
    saved: 'Saved',
    testConn: 'Test connection',
    testing: 'Testing…',
    connOk: 'Server is up (v{version})',
    connFail: 'Could not reach the server',
    resetDefaults: 'Reset to defaults',
    clearCache: 'Clear cache',
    cacheCleared: 'Cache cleared',
    privacy: 'Privacy policy',
    website: 'Website',
    privacyShort: 'Only the domain you analyze is sent to the server.',
    noDomain: 'This page has no analyzable domain.',
    restricted: 'Browser pages (chrome://, about:, file://) cannot be analyzed.',
    lastResult: 'Last result',
    offlineResult: 'Offline — showing the last saved result.',
    errNetwork: 'Network error. Check your connection and try again.',
    errTimeout: 'The server took too long. It may be waking up — try again.',
    err404: 'API not found. Check the API base URL in Settings.',
    err429: 'Daily quota reached. Try again tomorrow or upgrade to Pro.',
    err422: 'That domain is not valid.',
    errServer: 'Server error ({code}). Please try again.',
    errEmpty: 'Empty response from the server.',
    errOrigin: 'Click the extension icon on a normal website tab.',
    quota: 'Quota',
    pro: 'Pro',
    free: 'Free',
    used: 'used today',
    scoreLabel: 'score',
    high: 'high',
    medium: 'medium',
    low: 'low',
    status_Available: 'Available',
    status_ForSale: 'For sale',
    status_Parked: 'Parked',
    status_Developed: 'Developed',
    status_Expired: 'Expired',
    status_Unknown: 'Unknown',
    status_Invalid: 'Invalid',
    selectAll: 'Select all',
    copiedN: 'Copied {n} domains',
    openSite: 'Open website',
    version: 'Version',
    madeWith: 'Powered by DomainScout Pro API',
    settingsSavedReload: 'Reload the popup for the new language to apply everywhere.',
    permissionNeeded: 'Chrome needs permission to reach this API host.',
    permissionDenied: 'Permission was not granted for this host.',
    security: 'Privacy & security',
    analyticsNote: 'No analytics, no trackers, no ads.',
    serverNote: 'Requests go only to the API URL you configure.',
    storageNote: 'Settings, cache and watchlist stay on this device.',
    watchlistSync: 'Watchlist is also mirrored to your server when an API key is set.'
  },
  ar: {
    appName: 'DomainScout Pro',
    tagline: 'محلّل النطاقات',
    scanning: 'جارٍ تحليل النطاق…',
    waking: 'جارٍ إيقاظ الخادم… قد يستغرق دقيقة.',
    checking: 'جارٍ التحليل…',
    result: 'التحليل',
    flipScore: 'درجة الاستثمار',
    tier: 'التصنيف',
    estValue: 'القيمة المتوقعة',
    confidence: 'الثقة',
    registrar: 'المسجّل',
    expires: 'تاريخ الانتهاء',
    daysLeft: 'الأيام المتبقية',
    httpCode: 'HTTP',
    checkedAt: 'وقت الفحص',
    status: 'الحالة',
    note: 'ملاحظة',
    addWatch: 'أضف إلى المراقبة',
    removeWatch: 'إزالة من المراقبة',
    openRegister: 'تسجيل النطاق',
    openMarket: 'شراء من السوق',
    copyPitch: 'نسخ رسالة البيع',
    copied: 'تم النسخ',
    refresh: 'إعادة الفحص',
    watchlist: 'قائمة المراقبة',
    watchlistEmpty: 'لا نطاقات بعد. افحص نطاقاً وأضفه.',
    settings: 'الإعدادات',
    openSettings: 'الإعدادات',
    language: 'اللغة',
    langAuto: 'تلقائي (المتصفح)',
    langAr: 'العربية',
    langEn: 'English',
    apiBase: 'رابط الـ API',
    apiKey: 'مفتاح API (اختياري)',
    apiKeyHint: 'مطلوب فقط إن كان خادمك يفرضه.',
    save: 'حفظ',
    saved: 'تم الحفظ',
    testConn: 'اختبار الاتصال',
    testing: 'جارٍ الاختبار…',
    connOk: 'الخادم يعمل (v{version})',
    connFail: 'تعذّر الوصول إلى الخادم',
    resetDefaults: 'استعادة الافتراضي',
    clearCache: 'تفريغ الذاكرة المؤقتة',
    cacheCleared: 'تم تفريغ الذاكرة المؤقتة',
    privacy: 'سياسة الخصوصية',
    website: 'الموقع',
    privacyShort: 'يُرسل اسم النطاق الذي تفحصه فقط إلى الخادم.',
    noDomain: 'لا يوجد نطاق قابل للفحص في هذه الصفحة.',
    restricted: 'صفحات المتصفح الداخلية (chrome://, about:, file://) لا يمكن فحصها.',
    lastResult: 'آخر نتيجة',
    offlineResult: 'بلا إنترنت — تُعرض آخر نتيجة محفوظة.',
    errNetwork: 'خطأ في الشبكة. تحقّق من الاتصال وأعد المحاولة.',
    errTimeout: 'استغرق الخادم وقتاً طويلاً. قد يكون في وضع الإيقاظ — أعد المحاولة.',
    err404: 'لم يُعثر على الـ API. تحقّق من الرابط في الإعدادات.',
    err429: 'وصلت الحصة اليومية. أعد المحاولة غداً أو رقِّ إلى Pro.',
    err422: 'هذا النطاق غير صالح.',
    errServer: 'خطأ في الخادم ({code}). أعد المحاولة.',
    errEmpty: 'استجابة فارغة من الخادم.',
    errOrigin: 'اضغط أيقونة الإضافة على تبويب موقع عادي.',
    quota: 'الحصة',
    pro: 'Pro',
    free: 'مجاني',
    used: 'مستخدمة اليوم',
    scoreLabel: 'درجة',
    high: 'عالية',
    medium: 'متوسطة',
    low: 'منخفضة',
    status_Available: 'متاح',
    status_ForSale: 'للبيع',
    status_Parked: 'مُوقَف (Parked)',
    status_Developed: 'مطوّر',
    status_Expired: 'منتهٍ',
    status_Unknown: 'غير معروف',
    status_Invalid: 'غير صالح',
    selectAll: 'تحديد الكل',
    copiedN: 'تم نسخ {n} نطاقاً',
    openSite: 'فتح الموقع',
    version: 'الإصدار',
    madeWith: 'مدعوم بواجهة DomainScout Pro',
    settingsSavedReload: 'أعد فتح الإضافة لتطبيق اللغة الجديدة بالكامل.',
    permissionNeeded: 'يحتاج Chrome إلى إذن للوصول إلى هذا المضيف.',
    permissionDenied: 'لم يُمنح الإذن لهذا المضيف.',
    security: 'الخصوصية والأمان',
    analyticsNote: 'لا تحليلات، لا متتبّعات، لا إعلانات.',
    serverNote: 'الطلبات تُرسل فقط إلى رابط الـ API الذي تحدده.',
    storageNote: 'الإعدادات والذاكرة المؤقتة وقائمة المراقبة تبقى على جهازك.',
    watchlistSync: 'تُنسخ المراقبة إلى خادمك عند وجود مفتاح API.'
  }
};

export const SUPPORTED_LANGS = ['en', 'ar'];

export function resolveLang(setting) {
  if (setting === 'ar' || setting === 'en') return setting;
  const nav = (typeof navigator !== 'undefined' && (navigator.language || '')) || 'en';
  return nav.toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

export function t(lang, key, vars) {
  const table = MESSAGES[lang] || MESSAGES.en;
  let text = table[key] ?? MESSAGES.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}

export function statusLabel(lang, status) {
  const key = 'status_' + String(status || 'Unknown').replace(/\s+/g, '');
  const table = MESSAGES[lang] || MESSAGES.en;
  return table[key] || status || '—';
}

/** Apply direction + lang attributes and localize every [data-i18n] node. */
export function applyI18n(lang, root = document) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  root.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(lang, node.getAttribute('data-i18n'));
  });
  root.querySelectorAll('[data-i18n-title]').forEach((node) => {
    node.title = t(lang, node.getAttribute('data-i18n-title'));
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
    node.placeholder = t(lang, node.getAttribute('data-i18n-placeholder'));
  });
}
