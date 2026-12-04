# DomainScout Pro — Domain Analyzer (Chrome extension)

إضافة **Manifest V3** خفيفة تعرض تحليل أي نطاق تتصفحه: درجة الاستثمار، الحالة،
القيمة المتوقعة، المسجّل، وتاريخ الانتهاء — مع قائمة مراقبة محلية.

- بلا خطوة بناء (no bundler): JavaScript خالص + ES modules.
- بلا كود بعيد، بلا `eval`، بلا تحليلات أو إعلانات.
- عربي + إنجليزي مع دعم RTL كامل.
- تعمل مع واجهة DomainScout Pro (FastAPI) أو مع خادمك الخاص.

```
extension/
├── manifest.json          # MV3، الصلاحيات، الأيقونات
├── background.js          # قائمة النقر الأيمن + الافتراضيات
├── popup.html|css|js      # الواجهة الرئيسية
├── options.html|css|js    # الإعدادات
├── privacy.html           # سياسة الخصوصية (مضمّنة + للرفع)
├── lib/
│   ├── api.js             # عميل الـ API + أدوات النطاقات
│   ├── config.js          # الروابط والثوابت
│   ├── i18n.js            # القواميس ar/en
│   └── storage.js         # إعدادات/ذاكرة/مراقبة
├── _locales/{en,ar}       # اسم ووصف الإضافة في المتصفح
├── icons/                 # 16/32/48/128
├── store/                 # صور المتجر (ليست داخل الحزمة)
├── scripts/               # توليد الأيقونات والصور + التغليف
└── test/                  # أدوات اختبار غير مشمولة في الحزمة
```

---

## 1. التشغيل والاختبار

### أ. اختبار آلي بلا متصفح (الأسرع)

```bash
cd extension
node test/node-harness.mjs
```

يشغّل `popup.js` داخل DOM حقيقي (linkedom) مع واجهة API وهمية و12 حالة:
النجاح، العربية/RTL، خطأ 500، حصة 429، بلا إنترنت، الرجوع للذاكرة المؤقتة،
صفحة `chrome://`، قائمة المراقبة، الإضافة/الإزالة، نسخ رسالة البيع، بطء الخادم،
وروابط الأفلييت. النتيجة المتوقعة: `12/12 passed`.

### ب. اختبار الخادم الحقيقي (شبكة مطلوبة)

```bash
node test/live-api.mjs
# API: https://domainscout-api.onrender.com/api/v1
# health ok: ok v2.1.0
# check ok (1714 ms): example.com | Developed | score 99 | Premium Gem | $4,200 - $9,200
```

يستعمل نفس `lib/api.js` الذي يستعمله الـ popup، لذا فنجاحه يعني أن الإضافة
ستعمل فعلاً بعد التثبيت (وليس فقط مع الـ mock).

### ج. معاينة الواجهة في أي متصفح

```bash
cd extension
python3 test/dev-server.py 8765
# افتح: http://127.0.0.1:8765/test/preview.html
#        http://127.0.0.1:8765/test/suite.html   (اختبار داخل المتصفح)
```

`preview.html` يدعم: `?mode=ok|slow|error|quota|offline`، `?lang=ar`،
`?watched=1`، `?url=chrome://extensions`، `?clean=1` (بلا شريط أدوات).

### ج. تركيب الإضافة الحقيقي

**على الكمبيوتر (Chrome / Edge / Brave):**

1. `chrome://extensions`
2. فعّل **Developer mode**
3. **Load unpacked** ← اختر مجلد `extension/`
4. ثبّت الإضافة، افتح أي موقع، اضغط الأيقونة.

**على الأندرويد (Kiwi Browser — مثبّت على هذا الهاتف):**

1. Kiwi ← القائمة ← **Extensions**
2. `+ (from .zip/.crx/.user.js)` أو **Load unpacked**
3. اختر ملف `dist/domainscout-pro-extension-1.0.0.zip`.

---

## 2. الإعدادات المهمة قبل النشر

| الملف | الثابت | ماذا تغيّر |
|---|---|---|
| `manifest.json` | `host_permissions` | نطاق الـ API إن غيّرت اسم خدمة Render |
| `lib/config.js` | `DEFAULT_API_BASE` | نفس الرابط أعلاه (يجب أن يتطابقا) |
| `lib/config.js` | `SITE_URL` | رابط موقعك بعد النشر |
| `privacy.html` | `support@domainscoutpro.app` | بريد الدعم الحقيقي |
| `_locales/*/messages.json` | الاسم والوصف | يظهران في `chrome://extensions` |

> `DEFAULT_API_BASE` و`host_permissions` يجب أن يشيرا إلى نفس المضيف، وإلا
> سيفشل أول طلب بسبب غياب الإذن.

---

## 3. التغليف للرفع

```bash
cd extension
python3 scripts/package_extension.py
python3 scripts/verify_package.py      # فحص ذاتي: مراجع/صلاحيات/ترجمات
# → ../dist/domainscout-pro-extension-1.0.0.zip  (~46 KB)
```

الحزمة تحتوي ملفات التشغيل فقط (بدون `test/` أو `store/` أو `scripts/`).

الأصول:

```bash
python3 scripts/make_icons.py          # أيقونات 16/32/48/128
python3 scripts/make_store_assets.py   # لقطات 1280×800 + بطاقة ترويجية
```

---

## 4. كيف تتحدث الإضافة مع الـ API

| الاستدعاء | المسار | الاستخدام |
|---|---|---|
| `POST /check` | `{domain, options:{timeout, do_tlds}}` | التحليل الأساسي |
| `GET /health` | — | زر «اختبار الاتصال» في الإعدادات |
| `POST /watchlist` | `{domain}` | نسخ المراقبة (عند وجود مفتاح API) |
| `DELETE /watchlist/{domain}` | — | إزالة من الخادم |

- المهلة 78 ثانية لتحمّل إقلاع Render المجاني، مع رسالة
  «جارٍ إيقاظ الخادم…» بعد 6 ثوانٍ.
- أي نتيجة تُحفظ 10 دقائق محلياً؛ وإن انقطعت الشبكة تُعرض آخر نتيجة.
- الخادم يجب أن يسمح بـ CORS لمصدر `chrome-extension://…` — القيمة `*`
  في `ALLOWED_ORIGINS` تكفي.

---

## 5. استكشاف الأخطاء

| العرض | السبب المحتمل | الحل |
|---|---|---|
| «API not found» | رابط خاطئ في الإعدادات | اضبط `…/api/v1` بالضبط |
| «Daily quota reached» | تجاوز `FREE_DAILY_QUOTA` | انتظر أو ارفع القيمة في Render |
| «Network error» | لا إنترنت أو الخادم نائم | أعد المحاولة / افتح Render |
| «Permission was not granted» | رفض إذن المضيف | أعد الحفظ واقبل الإذن |
| الأيقونة لا تفتح شيئاً | صفحة `chrome://` | افتح موقعاً عادياً |

---

## 6. الخصوصية

- يُرسل **اسم النطاق فقط** إلى خادمك.
- لا قراءة لمحتوى الصفحات، ولا للسجل، ولا للنماذج.
- كل التخزين محلي (`chrome.storage.local`).
- التفاصيل في `privacy.html`.
