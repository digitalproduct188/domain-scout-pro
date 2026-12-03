# DomainScout Pro — موقع الويب

موقع تسويقي كامل (صفحة واحدة) لـ **DomainScout Pro** مع أدوات حية: فحص نطاق، ماسح جماعي، مولّد أسماء، اتجاهات السوق، تسعير، وFAQ. مبني بـ HTML/CSS/JS خالص — **بدون أي بناء (no build step)** وبدون أطر عمل أو CDNs إلا خطوط Google.

## 📁 الملفات

```
website/
├── index.html        # كل الأقسام + SEO + JSON-LD + data-i18n
├── css/style.css     # نظام تصميم كامل (أبيض/داكن، RTL/LTR، متجاوب)
├── js/app.js         # الترجمة، API، الأدوات، الحركات، التصدير
├── robots.txt        # استبدل example.com بنطاقك (يتم تلقائياً في GitHub Pages)
├── sitemap.xml       # استبدل example.com بنطاقك (يتم تلقائياً في GitHub Pages)
├── .nojekyll         # يمنع تجاهل ملفات CSS/JS على GitHub Pages
└── README.md
```

## ▶️ المعاينة محلياً

من داخل مجلد `website/`:

```bash
python3 -m http.server 8000
# ثم افتح http://localhost:8000
```

أو:

```bash
npx serve .
# أو: php -S localhost:8000
```

> لا تفتح `index.html` بـ `file://` مباشرة — بعض الميزات (fetch، clipboard) تحتاج خادماً محلياً.

## 🔌 الربط بالباكند (FastAPI)

في أعلى `js/app.js`:

```js
const API_BASE = window.DS_API_BASE || 'https://domainscout-api.onrender.com/api/v1';
```

- للإنتاج: القيمة الافتراضية تشير إلى خادم Render المجاني (الجاهز في `render.yaml`).
- للتطوير: افتح الـ backend على المنفذ 8000 ثم أضف قبل تحميل السكربت:

```html
<script>window.DS_API_BASE = 'http://localhost:8000/api/v1';</script>
```

يمكن أيضاً تجاوزها من الخارج قبل تحميل السكربت:

```html
<script>window.DS_API_BASE = 'https://api.example.com/api/v1';</script>
<script defer src="js/app.js"></script>
```

الـ CORS مفتوح في الباكند؛ في الإنتاج أضف نطاق موقعك إلى `ALLOWED_ORIGINS`.

الواجهات المستخدمة (راجع `docs/API_CONTRACT.md`):
`GET /health`، `POST /check`، `POST /bulk`، `POST /suggest`، `GET /trends`، `GET /stats`، `POST /subscribe`.

### وضع العرض (Demo fallback)

```js
const DEMO_MODE = true;  // نتائج تجريبية واقعية عند تعذر الوصول للـ API
```

- `true` (الافتراضي): أي فشل في الشبكة يعرض نتائج واقعية مع إشعار واضح — الموقع لا يتكسر أبداً أثناء المعاينة.
- `false`: تظهر رسائل خطأ حقيقية بدلاً من البيانات التجريبية.

شريط الحالة أعلى الصفحة يعرض: «الخادم متصل · بيانات مباشرة» أو «وضع العرض · بيانات تجريبية».

## 🌐 اللغة والاتجاه والثيم

- الافتراضي: **العربية** مع `dir="rtl"` وخط Cairo. زر `EN` في الشريط يبدّل إلى الإنجليزية و`dir="ltr"` وخط Inter.
- كل النصوص القابلة للترجمة تستخدم `data-i18n` / `data-i18n-placeholder`، والقاموس الكامل (عربي/إنجليزي) في أعلى `js/app.js`.
- اختيار اللغة والثيم يُحفظ في `localStorage` (`ds-lang`، `ds-theme`).

## 🔗 الأفلييت والدفع

روابط الأفلييت تُقرأ مباشرة من استجابة API لكل نطاق:

| الحقل في `DomainResult` | الزر في الواجهة |
|---|---|
| `register_url` | سجّل النطاق |
| `market_url` | اعرضه في السوق |
| `trademark_url` | فحص العلامة التجارية |

أضف علامة الأفلييت (`&aff=YOURTAG`) في إعدادات الباكند، أو عدّل دوال التوليد في `js/app.js` (`demoResult`). الروابط تُفتح دائماً في تبويب جديد مع `rel="noopener noreferrer"`.

أزرار الأسعار تستخدم `POST /subscribe` وتفتح `checkout_url` إن وُجد. لربط رابط دفع ثابت، ألغِ التعليق عن `CHECKOUT_URLS` داخل `initEvents()` في `js/app.js` وضع روابط Stripe / Play Billing الخاصة بك.

## 🚀 النشر

### Netlify
اسحب مجلد `website/` إلى [Netlify Drop](https://app.netlify.com/drop)، أو اربط المستودع:
- Build command: `(فارغ)`
- Publish directory: `website`

### Vercel
```bash
npx vercel --cwd website --prod
```
أو اربط المستودع واضبط Root Directory = `website`.

### Cloudflare Pages
اربط المستودع ← Framework: `None` ← Build command فارغ ← Output directory: `website`.

### GitHub Pages (موصى به — تلقائي)
الملف `.github/workflows/deploy-website.yml` جاهز: عند كل push إلى `main` يرفع
`website/` إلى Pages ويستبدل روابط `example.com` في canonical/sitemap برابط
المستودع تلقائياً.

1. ارفع المشروع إلى GitHub.
2. Settings → Pages → Build and deployment → Source: **GitHub Actions**.
3. انتظر اكتمال الـ workflow `Deploy Website (GitHub Pages)`.
4. الرابط: `https://<USERNAME>.github.io/<REPO>/`.

لنطاق مخصص، أضف ملف `CNAME` في جذر `website/` يحتوي على نطاقك، ثم حدّث
الروابط في `index.html`/`sitemap.xml`/`robots.txt` (أو عدّل الـ workflow).

## 🌍 نطاق مخصص و SSL

1. أضف نطاقك في لوحة المنصة (Netlify/Vercel/Cloudflare/GitHub Pages).
2. شهادة SSL مجانية تُفعّل تلقائياً (Let's Encrypt) — تأكد من تفعيل «Force HTTPS».
3. عدّل في `index.html`:
   - `<link rel="canonical">`
   - `og:url`، `og:image`، `twitter:image`
   - `SITE_URL` في `sitemap.xml`، و`Sitemap:` في `robots.txt`
4. أضف نطاقك إلى `ALLOWED_ORIGINS` في الباكند، وحدّث `API_BASE` إلى رابط HTTPS.
5. ضع صورة `og-image.png` (1200×630) في جذر الموقع لمعاينة روابط التواصل الاجتماعي.

## ✅ ملاحظة تحقق ذاتي

- كل معرّفات `id` المستخدمة في `js/app.js` موجودة في `index.html`.
- كل مفاتيح `data-i18n` موجودة في القاموسين العربي والإنجليزي.
- الجدول قابل للفرز بالدرجة، والتصدير يضيف BOM لدعم العربية في Excel.
- لا توجد مكتبات JS خارجية — يعمل الموقع عبر أي خادم ملفات ثابت.
