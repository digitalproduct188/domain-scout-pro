# DomainScout Pro — موقع الويب

موقع متعدد الصفحات بـ HTML/CSS/JS خالص (بلا خطوة بناء وبلا مكتبات خارجية غير خطوط Google).
يعرض نتائج الفحص من الـ API مع مصادرها ووقت الفحص، ويوسم كل قيمة تقديرية بوضوح.

## 📁 الملفات

```
website/
├── index.html        # الرئيسية: hero + روابط الأدوات + شفافية + إضافة + FAQ مختصر
├── check.html        # فحص نطاق واحد (تقبل ?domain=example.com)
├── bulk.html         # ماسح دفعات حتى 200 نطاق + تصفية/ترتيب + CSV
├── generator.html    # مولّد أسماء (اقتراح ≠ توفر)
├── extension.html    # تفاصيل إضافة المتصفح
├── faq.html          # أسئلة شائعة
├── about.html        # المنهجية والحدود
├── privacy.html      # سياسة الخصوصية (عربي/إنجليزي)
├── terms.html        # الشروط
├── 404.html          # صفحة خطأ noindex
├── css/style.css     # نظام تصميم (داكن/فاتح، RTL/LTR، متجاوب)
├── js/core.js        # منطق نقي: تحقق، دفعات، CSV، تواريخ (قابل لاختبار Node)
├── js/app.js         # الترجمة، API، تهيئة كل صفحة على حدة
├── test/             # node --test
├── sitemap.xml / robots.txt / _headers
└── README.md
```

## ✅ الاختبارات

```bash
node --test website/test/
```

تغطي:
- `core.test.mjs`: قبول/رفض النطاقات (شرطات، نقاط، طول، TLD)، التطبيع، تفكيك الدفعات
  (مكرر/غير صالح/فوق الحد)، CSV، التواريخ، مستويات الثقة.
- `pages.test.mjs`: وجود كل الصفحات، `lang/dir`، skip link، `main#main`، h1 واحد،
  عدم تكرار ids، عدم وجود `href="#"`، أن كل `data-i18n` موجود في القاموسين،
  تماثل مفاتيح ar/en، `aria-current` واحد، sitemap، وإقلاع `app.js` بلا استثناءات.
- `flows.test.mjs`: DOM وهمي يختبر نجاح الفحص (بيانات حقيقية بلا وسم تجريبي)،
  خطأ 429 بلا بيانات تجريبية، فشل الشبكة مع بيانات موسومة، رفض المدخل غير الصالح
  دون استدعاء API، جدول الدفعات، واقتراحات المولّد (نسخ + تحليل).

## 🔌 الربط بالباكند

```js
const API_BASE = window.DS_API_BASE || 'https://domainscout-api.onrender.com/api/v1';
```

للتطوير: أضف قبل `app.js`:

```html
<script>window.DS_API_BASE = 'http://localhost:8000/api/v1';</script>
```

### الحالات

- **تحميل**: skeleton ظاهر داخل كل أداة.
- **نجاح**: بطاقة/جدول بالنتائج + مصدر ووقت الفحص.
- **خطأ 422/429**: رسالة صريحة، **بلا** بيانات تجريبية.
- **فشل شبكة/مهلة**: بيانات تجريبية **موسومة** «بيانات تجريبية» عندما `DEMO_MODE = true`،
  وإلا رسالة خطأ. المهلة: 75s للفحص الفردي، 180s للدفعات، 20s للصحة.

## 🌐 اللغة والاتجاه

- الافتراضي عربي `dir="rtl"`، وزر `EN` يبدّل إلى `ltr`.
- كل النصوص عبر `data-i18n` / `data-i18n-placeholder` / `data-i18n-aria-label`،
  وعناوين الصفحات عبر `data-page-title` / `data-page-desc`.
- اللغة والثيم في `localStorage` (`ds-lang`, `ds-theme`).

## 🔗 روابط المسجّلين

تُقرأ من استجابة API لكل نطاق (`register_url`, `market_url`, `trademark_url`).
إن غاب رابط، يُخفى الزر بدل تركه `href="#"`. علامة الأفلييت تُضاف من الباكند
(`AFFILIATE_TAG`).

## 🚀 النشر

- **GitHub Pages**: `.github/workflows/deploy-website.yml` يشغّل الاختبارات ثم
  `website/scripts/set_site_url.mjs` ويرفع `website/`.
- **Cloudflare**: من `website/`؛ لتشغيل `404.html` على Workers أضف
  `"not_found_handling": "404-page"` في إعدادات الأصول.
- لا صفحة أسعار ولا دفع ولا حسابات: هذه الميزات غير مهيّأة، والموقع لا يدّعي غير ذلك.
