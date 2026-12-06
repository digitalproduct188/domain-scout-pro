# 🚀 DomainScout Pro v2.1.0 — منصة تصفّح وبيع الدومينات

[![Deploy Website](https://github.com/digitalproduct188/domain-scout-pro/actions/workflows/deploy-website.yml/badge.svg)](https://github.com/digitalproduct188/domain-scout-pro/actions/workflows/deploy-website.yml)
[![Build APK](https://github.com/digitalproduct188/domain-scout-pro/actions/workflows/build-apk.yml/badge.svg)](https://github.com/digitalproduct188/domain-scout-pro/actions/workflows/build-apk.yml)
[![الموقع](https://img.shields.io/badge/الموقع-مباشر-2ea44f)](https://digitalproduct188.github.io/domain-scout-pro/)

منصة متكاملة للربح من تجارة الدومينات (Domain Flipping)، تتكوّن من:

| المكوّن | المسار | التقنية | الوصف |
|---|---|---|---|
| 🔧 الباكند | `backend/` | Python · FastAPI | محرك التحليل (WHOIS/DNS/HTTP)، تقييم الدومين، مولّد الأسماء، API |
| 📱 التطبيق | `app/` | Flutter | تطبيق أندرويد جاهز للنشر على Google Play |
| 🌐 الموقع | `website/` | HTML/CSS/JS | موقع تسويقي + أداة فحص دومينات مباشرة (Cloudflare Pages) |
| 🧩 إضافة كروم | `extension/` | Manifest V3 · JS | تحليل النطاق أثناء التصفح + قائمة مراقبة |

## 🔗 روابط حيّة

| الرابط | المحتوى |
|---|---|
| <https://github.com/digitalproduct188/domain-scout-pro> | الكود المصدري (عام) |
| <https://domain-scout-pro.digitalproduct188.workers.dev/> | الموقع التسويقي (Cloudflare) |
| <https://digitalproduct188.github.io/domain-scout-pro/> | نسخة احتياطية (GitHub Pages) |
| <https://domain-scout-pro.digitalproduct188.workers.dev/extension.html> | صفحة إضافة كروم (والتثبيت اليدوي) |
| <https://domain-scout-pro.digitalproduct188.workers.dev/privacy.html> | سياسة الخصوصية (عربي/إنجليزي) |
| <https://domainscout-api.onrender.com/docs> | واجهة API التفاعلية (Swagger) |
| [Actions › Build APK](https://github.com/digitalproduct188/domain-scout-pro/actions/workflows/build-apk.yml) | تحميل APK/AAB المبني تلقائياً (Artifacts) |

> الموقع منشور على **Cloudflare** (https://domain-scout-pro.digitalproduct188.workers.dev)، ويُبنى تلقائياً من `website/`
> (دليل: [`docs/DEPLOY_CLOUDFLARE_AR.md`](docs/DEPLOY_CLOUDFLARE_AR.md)) وعلى
> **GitHub Pages** كنسخة احتياطية عبر `.github/workflows/deploy-website.yml`.
> الخادم يُنشر من `render.yaml` على Render.

## ✨ الميزات الرئيسية

- **فحص دومين مفرد**: WHOIS، DNS، HTTP، الحالة (متاح / للبيع / باركد / مُطوّر / منتهي).
- **Flip Score (0–100)**: مؤشر استثماري يجمع نوع الامتداد، الطول، العمر، وطلب الامتدادات الأخرى.
- **تقييم القيمة المتوقع** + مستوى الثقة.
- **فحص جماعي (Bulk)** مع ملخّص إحصائي وتصدير CSV.
- **مولّد أسماء دومينات** بأنماط (Brandable / Short / Keyword / Premium).
- **استخراج الدومينات والإيميلات** من أي نص.
- **رسالة بيع احترافية (Cold Pitch)** جاهزة للتخصيص وإرسالها لمالك الدومين المستهدف.
- **روابط أفلييت** (Namecheap / Sedo / USPTO) مدمجة في كل نتيجة.
- **قائمة مراقبة (Watchlist)** + سجل بحث + إحصاءات.
- **تعدد اللغات (عربي/إنجليزي)** + وضع ليلي + إعلانات AdMob + اشتراك Pro.
- **رابط خادم قابل للتعديل من الإعدادات** + فحص اتصال حقيقي (`/health`) + وضع اختبار Pro.

## 🏗️ البنية

```
DomainScoutPro/
├── backend/     # FastAPI API   → uvicorn app.main:app --port 8000
├── app/         # Flutter app   → flutter build appbundle
├── website/     # Static site   → انشرها على Netlify/Vercel/Cloudflare
├── extension/   # Chrome extension (MV3) → ZIP للرفع على Web Store
├── docs/        # الوثائق والخطط
└── README.md
```

 All components communicate through the REST API defined in [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md).

## 🚀 البدء السريع

### 1) تشغيل الباكند
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # عدّل روابط الأفلييت هنا
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### 2) تشغيل التطبيق
```bash
cd app
flutter pub get
flutter run
# للإنتاج: flutter build appbundle --release
```
> يمكن تغيير رابط الخادم من **الإعدادات ← الخادم** داخل التطبيق (بلا إعادة بناء)، أو عبر
> `--dart-define=API_BASE_URL=...`. القيمة الافتراضية في `lib/config.dart`.

### 3) تشغيل الموقع
```bash
cd website
python3 -m http.server 8000   # أو انشر المجلد مباشرة على Netlify
```
> عدّل `API_BASE` أعلى `js/app.js` ليشير إلى السيرفر.

### 4) الإضافة (Chrome)
```bash
cd extension
node test/node-harness.mjs          # 12/12 اختبار
python3 scripts/package_extension.py # → ../dist/domainscout-pro-extension-1.0.0.zip
```
> للتركيب اليدوي: `chrome://extensions` ← Developer mode ← Load unpacked ← مجلد `extension/`.
> تفاصيل كاملة: [`extension/README.md`](extension/README.md).

## 📚 الوثائق

- [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) — عقد الـ API الكامل.
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — نشر الباكند والموقع على السحابة.
- [`docs/EXTENSION_PUBLISH_AR.md`](docs/EXTENSION_PUBLISH_AR.md) — **نشر الإضافة على Chrome Web Store خطوة بخطوة**.
- [`extension/STORE_LISTING.md`](extension/STORE_LISTING.md) — نصوص المتجر والصلاحيات وسياسة البيانات جاهزة للنسخ.
- [`docs/MONETIZATION.md`](docs/MONETIZATION.md) — استراتيجية الربح (أفلييت، إعلانات، اشتراكات).
- [`docs/PLAY_STORE.md`](docs/PLAY_STORE.md) — قائمة تحقق نشر التطبيق على Google Play.
- [`docs/APK_DOWNLOAD.md`](docs/APK_DOWNLOAD.md) — كيفية بناء APK وتحميله مجاناً عبر GitHub Actions.

## ⚠️ ملاحظات مهمة

- استعلامات WHOIS عبر المنفذ 43 قد تكون محجوبة على بعض مزوّدي السحابة/الشبكات؛ الباكند يتضمّن بديل DNS-over-HTTPS.
- ضع روابط الأفلييت الخاصة بك في `.env` و`lib/config.dart` و`js/app.js` قبل النشر.
- هذه الأداة للبحث فقط؛ تحقّق دائماً من القوانين المحلية والعلامات التجارية قبل شراء أي دومين.

---

صُنع لبناء مشروع تجاري حقيقي في مجال الدومينات 💼.
