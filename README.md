# DomainScout Pro v2.2.0 — أدوات بحث وتحليل النطاقات

[![Deploy Website](https://github.com/digitalproduct188/domain-scout-pro/actions/workflows/deploy-website.yml/badge.svg)](https://github.com/digitalproduct188/domain-scout-pro/actions/workflows/deploy-website.yml)
[![Backend smoke test](https://github.com/digitalproduct188/domain-scout-pro/actions/workflows/backend-check.yml/badge.svg)](https://github.com/digitalproduct188/domain-scout-pro/actions/workflows/backend-check.yml)
[![Build APK](https://github.com/digitalproduct188/domain-scout-pro/actions/workflows/build-apk.yml/badge.svg)](https://github.com/digitalproduct188/domain-scout-pro/actions/workflows/build-apk.yml)
[![الموقع](https://img.shields.io/badge/الموقع-مباشر-2ea44f)](https://domain-scout-pro.digitalproduct188.workers.dev/)

منصة عربية لفحص النطاقات: تقرأ WHOIS وDNS وHTTP، تعرض مصدر كل معلومة ووقت الفحص، وتضيف درجة فرصة وقيمة سعرية **تقديرية** موسومة بوضوح. لا حسابات، ولا خطط مدفوعة قابلة للشراء حالياً، ولا وعود ربح.

| المكوّن | المسار | التقنية | الوصف |
|---|---|---|---|
| 🔧 الباكند | `backend/` | Python · FastAPI | WHOIS/DNS/HTTP، درجة تقديرية، مولّد أسماء، API |
| 📱 التطبيق | `app/` | Flutter | تطبيق أندرويد (يُبنى عبر CI) |
| 🌐 الموقع | `website/` | HTML/CSS/JS | موقع متعدد الصفحات + أدوات مباشرة (Cloudflare) |
| 🧩 إضافة المتصفح | `extension/` | Manifest V3 · JS | تحليل النطاق أثناء التصفح + قائمة مراقبة محلية |

## 🔗 روابط حيّة

| الرابط | المحتوى |
|---|---|
| <https://domain-scout-pro.digitalproduct188.workers.dev/> | الموقع (Cloudflare) |
| <https://digitalproduct188.github.io/domain-scout-pro/> | نسخة احتياطية (GitHub Pages) |
| <https://domainscout-api.onrender.com/docs> | واجهة API التفاعلية (Swagger) |
| <https://domainscout-api.onrender.com/api/v1/health> | حالة الخادم |
| [Actions › Build APK](https://github.com/digitalproduct188/domain-scout-pro/actions/workflows/build-apk.yml) | تحميل APK/AAB المبني تلقائياً (Artifacts) |

> الموقع يُنشر على **Cloudflare** من `website/` (دليل: [`docs/DEPLOY_CLOUDFLARE_AR.md`](docs/DEPLOY_CLOUDFLARE_AR.md))،
> وعلى **GitHub Pages** كنسخة احتياطية عبر `.github/workflows/deploy-website.yml` بعد تشغيل اختبارات الموقع.
> الخادم يُنشر من `render.yaml` على Render.

## 🌐 صفحات الموقع

| الصفحة | الملف | الوظيفة |
|---|---|---|
| الرئيسية | `index.html` | نظرة عامة + فحص سريع + روابط الأدوات + شفافية |
| فحص نطاق | `check.html` | فحص فردي؛ تقبل `?domain=example.com` |
| الماسح الجماعي | `bulk.html` | حتى 200 نطاق، تقرير مدخلات، بحث/تصفية/ترتيب، تصدير CSV |
| مولّد الأسماء | `generator.html` | اقتراحات + نسخ + إرسال للفحص (الاقتراح ≠ توفر) |
| سجل النطاق | `history.html` | RDAP + Wayback CDX + crt.sh مع مصدر كل تاريخ |
| الأسعار والتوفر | `pricing.html` | أسعار Porkbun العامة + فحص توفر بطبقتين |
| العلامات التجارية | `trademark.html` | بحث USPTO (طبقة اختيارية) + رابط بحث عام |
| المنتهية والمعروضة | `expired.html` | closeout والسوق الثانوي عبر Porkbun (طبقة اختيارية) |
| إضافة المتصفح | `extension.html` | تفاصيل الإضافة والتثبيت اليدوي |
| الأسئلة الشائعة | `faq.html` | إجابات صريحة عن الحصص والبيانات والتوفر |
| حول المنصة | `about.html` | المصادر والحدود وما لم يُنفَّذ |
| الخصوصية / الشروط | `privacy.html` / `terms.html` | سياسات قانونية (عربي/إنجليزي للخصوصية) |
| 404 | `404.html` | صفحة خطأ `noindex` بروابط عمل |

- لا اشتراكات ولا دفع ولا تسجيل دخول. صفحة «الأسعار» تعرض قائمة أسعار المسجّل فقط، وليست خطط اشتراك.
- كل الأزرار والروابط تعمل؛ لا روابط `href="#"` شكلية.
- واجهة عربية RTL كاملة مع تبديل إنجليزي، ومفاتيح i18n موحّدة في `website/js/app.js`.
- النتائج تعرض المصادر (WHOIS/DNS/HTTP) ووقت الفحص، وتوسم الدرجة والقيمة بـ«تقديري».
- عند فشل الـ API: خطأ واضح، أو بيانات تجريبية **موسومة** عندما `DEMO_MODE = true`.

## ✨ ما هو منفَّذ فعلاً

- **فحص نطاق واحد**: WHOIS عبر TCP/43، سجلات A/NS/MX عبر DNS، طلب HTTP واحد، وتواريخ التسجيل والانتهاء إن توفرت.
- **درجة فرصة (0–100)**: حساب استدلالي من الامتداد وطول الاسم وعمر التسجيل والبيانات المتاحة. أداة ترتيب، ليست تقييماً سوقياً.
- **قيمة سعرية تقديرية + مستوى ثقة**: نطاق سعري موسوم «تقديري»، لا سعر بيع.
- **فحص جماعي**: تحقق مستقل لكل نطاق، إبلاغ عن المكرر وغير الصالح (من الخادم أيضاً)، بحث/تصفية/ترتيب، وتصدير CSV حقيقي.
- **مولّد أسماء**: أربعة أنماط مع تحويل صوتي للكلمات العربية.
- **رسالة بيع قابلة للنسخ** مبنية على بيانات النتيجة.
- **قائمة مراقبة**: محلية في التطبيق/الإضافة، ومزامنة اختيارية بمفتاح API (معزولة لكل مفتاح).
- **سجل النطاق**: أحداث RDAP + أول/آخر لقطة Wayback + شهادات crt.sh، لكل مصدر وقت جمعه وحالته.
- **أسعار الامتدادات**: قائمة Porkbun العامة (بلا مفتاح، كاش 24 ساعة) مع تمييز أن السعر لحظي وقد يختلف عند الدفع.
- **توفر بطبقتين**: RDAP أولاً، ثم تأكيد المسجّل عند وجود مفاتيح Porkbun. «غير مؤكد» لا يُعرض أبداً كـ«متاح».
- **فحص USPTO للعلامات**: خلف `FEATURE_TRADEMARK_ENABLED` + مفتاح USPTO؛ الرابط العام يعمل بلا مفتاح.
- **النطاقات المنتهية/المعروضة**: closeout والسوق الثانوي من Porkbun خلف `FEATURE_EXPIRED_ENABLED` + مفاتيح القراءة فقط.
- **إضافة Manifest V3** خالصة JavaScript، بلا كود بعيد ولا متتبّعات.

## 🚧 غير منفَّذ أو غير مهيّأ (بصراحة)

- **الحسابات وتسجيل الدخول**: غير منفَّذة.
- **الدفع والخطط المدفوعة**: غير مهيّأة؛ `STRIPE_CHECKOUT_URL` فارغ، ولا صفحة أسعار.
- **بيانات الكلمات المفتاحية/CPC/مبيعات النطاقات**: لا يوجد مزوّد، فلا تُعرض.
- **قوائم «تنتهي خلال X يوماً» على ملايين النطاقات**: غير ممكنة مجاناً، ولا ندّعيها. المعروض هو closeout/aftermarket الفعلي من Porkbun فقط.
- **بحث علامات USPTO الآلي وقوائم المنتهية**: الكود جاهز لكن الطبقتين معطّلتان حتى تُضاف `USPTO_API_KEY` ومفاتيح Porkbun. بدونهما يظهر «غير مهيأة» بلا أي نتيجة مُختلقة.
- **ICANN CZDS**: لم يُطلب الحساب بعد؛ عند الموافقة يمكن إضافة ملفات النطاقات المسقطة/المسجّلة حديثاً (ليست بحثاً حياً عن ملايين النطاقات).
- **الإعلانات**: كود AdMob موجود في التطبيق لكنه معطّل حتى تُضاف معرّفات حقيقية.
- **مزامنة الحصص عالمياً**: العدادات في ذاكرة كل نسخة خادم؛ `REDIS_URL` محجوز وغير مستخدم.

## 🧪 الاختبارات

```bash
# الموقع: منطق نقي + فحص الصفحات وi18n والروابط وRTL + إقلاع app.js
node --test website/test/

# الباكند: إقلاع التطبيق، تحقق المدخلات، الحصص/429، عدم تسريب المفاتيح (بلا شبكة)
cd backend && pip install -r requirements.txt && python scripts/smoke_test.py

# الإضافة
cd extension && node test/node-harness.mjs
```

> لا تُشغَّل اختبارات الباكند محلياً على هذه البيئة (pydantic-core لا يُثبَّت على Python 3.14/Android)؛
> تعمل في CI على Python 3.11. لا يُدّعى نجاح اختبار لم يُشغَّل.

## 🏗️ البنية

```
DomainScoutPro/
├── backend/     # FastAPI API   → uvicorn app.main:app --port 8000
├── app/         # Flutter app   → flutter build appbundle
├── website/     # Static site   → Cloudflare / GitHub Pages
│   ├── js/core.js   # منطق نقي قابل للاختبار (تحقق، دفعات، CSV)
│   ├── js/app.js    # i18n + تهيئة الصفحات
│   └── test/        # node --test
├── extension/   # Chrome extension (MV3)
├── docs/        # الوثائق
└── README.md
```

## 🚀 البدء السريع

### 1) الباكند
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### 2) الموقع
```bash
cd website
python3 -m http.server 8000
```
> `API_BASE` أعلى `js/app.js` (أو `window.DS_API_BASE`) يحدد عنوان الخادم.
> `DEMO_MODE = false` يعطّل البيانات التجريبية ويعرض رسالة خطأ فقط.

### 3) التطبيق
```bash
cd app
flutter pub get
flutter run
```

### 4) الإضافة
```bash
cd extension
node test/node-harness.mjs
python3 scripts/package_extension.py
```
> التركيب اليدوي: `chrome://extensions` ← Developer mode ← Load unpacked ← مجلد `extension/`.

## ⚙️ متغيرات البيئة (Render / الباكند)

| المتغير | الافتراضي | الوصف |
|---|---|---|
| `ALLOWED_ORIGINS` | `*` | أصول CORS مفصولة بفواصل |
| `PRO_API_KEYS` | فارغ | مفاتيح Pro (مفصولة بفواصل) — فارغ = لا مفاتيح |
| `FREE_DAILY_QUOTA` / `PRO_DAILY_QUOTA` | `100` / `1000` | حصة الطلبات اليومية لكل IP/مفتاح |
| `CACHE_TTL_SECONDS` | `900` | مدة التخزين المؤقت لنتائج الفحص |
| `AFFILIATE_TAG` | فارغ | وسم الأفلييت في روابط المسجّلين |
| `STRIPE_CHECKOUT_URL` | فارغ | فارغ = الدفع غير مهيّأ (وهو الوضع الحالي) |
| `FEATURE_HISTORY_ENABLED` | `true` | سجل النطاق (RDAP/Wayback/crt.sh) — بلا مفتاح |
| `FEATURE_PRICING_ENABLED` | `true` | أسعار TLD + فحص التوفر بطبقتين |
| `FEATURE_TRADEMARK_ENABLED` | `false` | بحث USPTO — يحتاج `USPTO_API_KEY` |
| `FEATURE_EXPIRED_ENABLED` | `false` | closeout/aftermarket — يحتاج مفاتيح Porkbun |
| `PORKBUN_API_KEY` / `PORKBUN_SECRET_API_KEY` | فارغ | مفاتيح قراءة فقط؛ تُرسل من الخادم فقط ولا تصل للمتصفح |
| `USPTO_API_KEY` | فارغ | مفتاح مجاني من `data.uspto.gov/apikey` |
| `USPTO_API_URL` | `https://api.uspto.gov/api/v1/trademark/search` | مسار USPTO القابل للضبط |
| `HISTORY_TIMEOUT_SECONDS` / `HISTORY_CACHE_SECONDS` | `12` / `21600` | مهلة كل مصدر وكاش السجل |
| `PRICING_CACHE_SECONDS` | `86400` | كاش قائمة أسعار Porkbun |
| `PORKBUN_TIMEOUT_SECONDS` / `USPTO_TIMEOUT_SECONDS` | `12` / `15` | مهل المصادر |
| `VERSION` | `2.2.0` | يظهر في `/health` |

## 📚 الوثائق

- [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) — عقد الـ API وحقول الاستجابة.
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — نشر الباكند والموقع.
- [`docs/EXTENSION_PUBLISH_AR.md`](docs/EXTENSION_PUBLISH_AR.md) — نشر الإضافة (يحتاج حساب مطوّر).
- [`docs/MONETIZATION.md`](docs/MONETIZATION.md) — أفكار الربح وحالة تنفيذها.
- [`docs/PLAY_STORE.md`](docs/PLAY_STORE.md) — قائمة تحقق نشر التطبيق.
- [`docs/APK_DOWNLOAD.md`](docs/APK_DOWNLOAD.md) — بناء APK عبر GitHub Actions.

## ⚠️ ملاحظات

- استعلامات WHOIS عبر المنفذ 43 قد تُحجب على بعض مزوّدي السحابة؛ النتيجة تصبح Unknown بدل التخمين.
- التوفر لحظة الفحص فقط؛ أكّده لدى المسجّل قبل الدفع.
- الدرجات والقيم تقديرية وليست نصيحة مالية.
- بعض روابط المسجّلين قد تكون أفلييت؛ لا توجد شراكة رسمية معلنة.

---

صُنع لأغراض البحث وتحليل النطاقات.
