# 🛠️ دليل المطوّر — DomainScout Pro v2.1.0

هذا الملف يشرح **كل ما تحتاجه** لتشغيل المشروع وتطويره ونشره من الصفر.

---

## 0) الجديد في الإصدار 2.1.0

| الميزة | ماذا تعني عملياً |
|---|---|
| **رابط الخادم قابل للتعديل من داخل التطبيق** | الإعدادات ← الخادم ← الصق الرابط ← «حفظ واختبار». لا تحتاج إعادة بناء APK عند تغيير السيرفر. |
| **مؤشر اتصال حقيقي** | التطبيق ينفّذ `GET /health` فعلياً ويعرض «متصل / تعذّر الاتصال» بدل النص الوهمي السابق. اضغط على المؤشر لإعادة الفحص. |
| **وضع اختبار Pro** | الإعدادات ← وضع الاختبار ← فعّل «ميزات Pro». يزيل الإعلانات، يفتح شاشة Pro، ويرفع حصة العرض إلى 500/يوم — محلياً فقط. |
| **مهلة أطول** | 75 ثانية بدل 25، لتتحمّل إقلاع Render المجاني البطيء. |
| **Workflow محسّن** | إدخال رابط الخادم يدوياً عند تشغيل البناء، وبناء APK شامل لكل المعماريات. |

> وضع اختبار Pro مفعّل افتراضياً. لبناء نسخة إنتاج:
> `--dart-define=ENABLE_PRO_TEST=false`

---

## 1) ما الذي ستحصل عليه؟

المشروع ثلاثي المكوّنات، وكلها تتواصل عبر REST API واحد:

| المكوّن | المجلد | التقنية | الأسطر التقريبية |
|---|---|---|---|
| الباكند (API) | `backend/` | Python 3.11+ · FastAPI · Pydantic | ~2,200 |
| التطبيق (Android) | `app/` | Flutter 3 · Dart · Material 3 | ~4,000 |
| الموقع التسويقي + أداة الفحص | `website/` | HTML/CSS/JS خالص (بدون بناء) | ~1,700 |
| التوثيق | `docs/` | Markdown | — |
| سكربتات CI/CD | `.github/workflows/` | GitHub Actions | — |

```
DomainScoutPro/
├── backend/
│   ├── Dockerfile              # صورة النشر
│   ├── requirements.txt        # تبعيات Python
│   ├── .env.example            # قالب الإعدادات (انسخه إلى .env)
│   └── app/
│       ├── main.py             # نقطة تشغيل FastAPI
│       ├── config.py           # كل الإعدادات من متغيرات البيئة
│       ├── schemas.py          # نماذج الطلبات/الردود
│       ├── routers/            # domains · generator · watchlist · analytics · system
│       └── services/           # domain_scout · enrich · value · generator · cache · store · rate_limit
├── app/
│   ├── pubspec.yaml
│   ├── build_apk.sh            # بناء APK + AAB بأمر واحد
│   ├── lib/
│   │   ├── config.dart         # ⚠️ أهم ملف: رابط الـ API + AdMob + الاشتراك
│   │   ├── main.dart
│   │   ├── screens/            # 9 شاشات
│   │   ├── widgets/            # 9 مكوّنات واجهة
│   │   ├── providers/          # إدارة الحالة (Provider)
│   │   ├── services/           # api · storage · admob
│   │   ├── models/             # نماذج البيانات
│   │   └── l10n/               # عربي/إنجليزي
│   └── android/                # مشروع Android (Kotlin + Gradle)
├── website/                    # index.html · css · js · privacy · terms · sitemap
├── docs/                       # 8 أدلة (نشر، ربح، متجر، API…)
├── docker-compose.yml
├── render.yaml                 # نشر الباكند على Render بضغطة
└── domain_scout.py             # النسخة CLI الأصلية (مرجعية)
```

---

## 2) المتطلبات

### لتطوير الباكند
| الأداة | الإصدار | ملاحظة |
|---|---|---|
| Python | 3.11 أو أحدث | 3.12/3.13 مدعوم |
| pip + venv | — | مدمج مع Python |

### لتطوير التطبيق
| الأداة | الإصدار | ملاحظة |
|---|---|---|
| Flutter SDK | 3.22+ (Dart ≥ 3.0) | `flutter --version` |
| JDK | **17** | إلزامي لـ Gradle الحديث |
| Android SDK | **Platform 36 + Build-Tools 35** | لأن `targetSdk/compileSdk = 36` |
| Android Studio | Hedgehog+ (اختياري) | أو بناء من الطرفية |
| جهاز/محاكي | Android 7.0+ (minSdk) | |

### للموقع
لا شيء — أي متصفح، أو `python3 -m http.server`.

### حسابات ستحتاجها عند النشر (تدفع مرة أو شهرية)
| الحساب | التكلفة | لماذا |
|---|---|---|
| Google Play Console | 25$ مرة واحدة | نشر التطبيق |
| AdMob | مجاني | الإعلانات |
| Stripe | مجاني (عمولة عند البيع) | اشتراك الموقع |
| برامج أفلييت (Namecheap / Sedo / Dan) | مجاني | العمولات |
| Render / Railway / VPS | 0–7$/شهر | استضافة الباكند |
| Netlify / Cloudflare Pages | مجاني | استضافة الموقع |
| دومين `.com` | 10–15$/سنة | الهوية + سياسة الخصوصية |

---

## 3) تشغيل الباكند محلياً (5 دقائق)

```bash
cd DomainScoutPro/backend

python3 -m venv .venv
source .venv/bin/activate            # على Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env                 # ثم عدّل القيم
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- التوثيق التفاعلي: <http://localhost:8000/docs>
- فحص سريع: <http://localhost:8000/api/v1/health>

اختبار أول طلب:

```bash
curl -X POST http://localhost:8000/api/v1/check \
  -H "Content-Type: application/json" \
  -d '{"domain":"example.com"}'
```

### أهم متغيرات `.env`

| المتغير | الافتراضي | ماذا تفعل |
|---|---|---|
| `AFFILIATE_TAG` | `YOURTAG` | **غيّره** إلى معرّفك في Namecheap/Sedo |
| `AFFILIATE_REGISTER_URL` | رابط Namecheap | يحلّ محل `{domain}` |
| `AFFILIATE_MARKET_URL` | رابط Sedo | سوق الدومينات |
| `ALLOWED_ORIGINS` | `*` | في الإنتاج ضع نطاق موقعك فقط |
| `FREE_DAILY_QUOTA` | `100` | حد الفحص المجاني يومياً لكل IP |
| `PRO_DAILY_QUOTA` | `1000` | حد المفتاح المدفوع |
| `CACHE_TTL_SECONDS` | `3600` | مدة كاش نتيجة الدومين |
| `STRIPE_CHECKOUT_URL` | رابط تجريبي | رابط الدفع الحقيقي |

> ⚠️ `WHOIS` يستخدم المنفذ 43. إن كان مزوّد الاستضافة يحجبه، الكود يتحوّل تلقائياً إلى DNS-over-HTTPS، لكن بعض بيانات التسجيل قد تنقص.

---

## 4) تشغيل التطبيق

```bash
cd DomainScoutPro/app
flutter pub get

# محاكي أندرويد (10.0.2.2 = جهازك المضيف)
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:8000/api/v1

# جهاز حقيقي على نفس الشبكة (استبدل IP بجهاز الكمبيوتر)
flutter run --dart-define=API_BASE_URL=http://192.168.1.10:8000/api/v1
```

لتغيير الرابط بشكل دائم، عدّل القيمة الافتراضية في `app/lib/config.dart`، أو — الأسهل — غيّره من داخل التطبيق:
**الإعدادات ← الخادم ← الصق الرابط ← «حفظ واختبار»**. يُحفظ على الجهاز ويُستخدم فوراً دون إعادة بناء.

### وضع اختبار الميزات المدفوعة

من **الإعدادات ← وضع الاختبار** فعّل «تفعيل ميزات Pro للاختبار». ستحصل على:

- إخفاء كل الإعلانات البانرية والبيتانية.
- شاشة Premium تعرض «الخطة الحالية: Pro».
- حصة يومية معروضة 500 بدل 25.
- تجربة كامل واجهة Pro قبل ربط الدفع الحقيقي.

> هذا الوضع محلي ولا يغيّر اشتراكاً حقيقياً. عند البيع الفعلي ابنِ بـ `ENABLE_PRO_TEST=false`.

### بناء نسخة الإصدار

```bash
cd DomainScoutPro/app
chmod +x build_apk.sh
./build_apk.sh https://api.yourdomain.com/api/v1 YOURTAG
```

أو يدوياً مع التحكم الكامل:

```bash
flutter build apk --release \
  --dart-define=API_BASE_URL=https://api.yourdomain.com/api/v1 \
  --dart-define=ENABLE_PRO_TEST=true
```

النواتج في `app/build/app/outputs/`:

| الملف | الاستخدام |
|---|---|
| `flutter-apk/app-arm64-v8a-release.apk` | معظم الهواتف الحديثة |
| `flutter-apk/app-armeabi-v7a-release.apk` | أجهزة قديمة |
| `flutter-apk/app-x86_64-release.apk` | محاكيات |
| `flutter-apk/app-release.apk` | شامل لكل المعماريات |
| `bundle/release/app-release.aab` | **الرفع على Google Play** |

> نسخة APK جاهزة ومضغوطة موجودة في `app/apk/app-arm64-v8a-stripped.apk` (~17MB).

### توقيع نسخة النشر
أنشئ `app/android/key.properties`:

```properties
storePassword=YOUR_PASSWORD
keyPassword=YOUR_PASSWORD
keyAlias=upload
storeFile=/absolute/path/to/upload-keystore.jks
```

وأنشئ المفتاح:

```bash
keytool -genkeypair -v -keystore upload-keystore.jks \
  -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

> الملف `key.properties` و`*.jks` مستثنيان في `.gitignore` — لا ترفعهما أبداً.

---

## 5) تشغيل الموقع

```bash
cd DomainScoutPro/website
python3 -m http.server 5500
# افتح http://localhost:5500
```

قبل النشر عدّل:

1. `website/js/app.js` → `API_BASE` (أو `window.DS_API_BASE` في `index.html`).
2. `website/sitemap.xml` و`robots.txt` → نطاقك الحقيقي.
3. `website/privacy.html` و`terms.html` → بيانات التواصل.

النشر: اسحب مجلد `website/` إلى Netlify Drop، أو اربطه بـ Cloudflare Pages / GitHub Pages.

---

## 5.1) إضافة كروم

```bash
cd DomainScoutPro/extension
node test/node-harness.mjs            # 12/12 اختبار DOM بلا متصفح
python3 -m http.server 8765           # معاينة: /test/preview.html
python3 scripts/package_extension.py  # → dist/domainscout-pro-extension-1.0.0.zip
```

- التركيب اليدوي: `chrome://extensions` ← Developer mode ← **Load unpacked** ← مجلد `extension/`.
- الصور والأيقونات: `python3 scripts/make_icons.py` و`python3 scripts/make_store_assets.py`.
- النشر على Chrome Web Store: [`EXTENSION_PUBLISH_AR.md`](EXTENSION_PUBLISH_AR.md).
- نصوص المتجر وتبرير الصلاحيات: [`../extension/STORE_LISTING.md`](../extension/STORE_LISTING.md).

> **مهم:** `DEFAULT_API_BASE` في `extension/lib/config.js` يجب أن يطابق
> `host_permissions` في `extension/manifest.json`، وإلا فشل أول طلب.

---

## 6) الملفات التي ستعدّلها فعلياً

| الملف | ماذا تغيّر فيه |
|---|---|
| `backend/.env` | الأفلييت، الحصص، Stripe، CORS |
| `app/lib/config.dart` | `apiBaseUrl` · `affiliateTag` · `adMobAppId` · معرّفات الإعلانات · `privacyPolicyUrl` · `subscribeFallbackUrl` |
| `app/android/app/build.gradle` | `applicationId` · `versionCode` · `versionName` · `signingConfig` |
| `website/js/app.js` | `API_BASE` |
| `render.yaml` | متغيرات الإنتاج |
| `app/pubspec.yaml` | الإصدار والتبعيات |

---

## 7) ما هو مكتمل وما هو ناقص

### ✅ مكتمل ويعمل
- فحص دومين مفرد + جماعي (WHOIS/DNS/HTTP/TLDs)
- مؤشر Flip Score + تقييم القيمة + مستوى الثقة
- مولّد أسماء (Brandable / Short / Keyword / Premium)
- استخراج دومينات وإيميلات من نص
- رسالة بيع Cold Pitch جاهزة
- قائمة مراقبة + سجل بحث + إحصاءات + Trends
- تعدد لغات (ع/EN) + وضع ليلي
- تصميم كامل + 9 شاشات + اختبارات API
- نشر جاهز (Docker · Render · GitHub Actions)
- APK مبني ومشتغل

### ⚠️ يحتاج إكمال قبل الاستثمار
| # | المهمة | أين |
|---|---|---|
| 1 | **معرّفات AdMob حقيقية** (الإعلانات معطّلة الآن) | `app/lib/config.dart` |
| 2 | **ربط الدفع**: Google Play Billing داخل التطبيق + Stripe للموقع | `premium_screen.dart` + باكند `/subscribe` |
| 3 | **معرّف الأفلييت الحقيقي** | `.env` + `render.yaml` + `config.dart` |
| 4 | **تخزين دائم**: `store.py` و`rate_limit.py` في الذاكرة فقط — تضيع عند إعادة التشغيل | استبدلهما بـ SQLite/PostgreSQL + Redis |
| 5 | **توحيد معرّف الحزمة**: `applicationId = com.domain_scout.pro` بينما `PLAY_BILLING_URL` يشير إلى `com.domainscoutpro` | `build.gradle` + `config.py` |
| 6 | **مصادقة Pro**: توليد وإدارة `X-API-Key` والتحقق من الاشتراك | باكند جديد |
| 7 | **CI للنشر الموقّع** + اختبارات آلية | `.github/workflows/` |
| 8 | **أصول المتجر**: أيقونة 512×512، Feature Graphic 1024×500، 4–8 لقطات شاشة | Play Console |

---

## 8) خطة أول 30 يوماً

| الأسبوع | المهمة |
|---|---|
| 1 | تشغيل محلي + تغيير الأفلييت + نشر الباكند على Render + الموقع على Cloudflare |
| 2 | AdMob + بناء APK/AAB موقّع + إنشاء تطبيق في Play Console |
| 3 | Play Billing/Stripe + تفعيل شاشة Pro + أصول المتجر |
| 4 | إطلاق + 5 مقالات SEO + قياس التحويل والعمولات |

**مؤشر النجاح ليس التحميلات**، بل عدد الزيارات التي تتحول إلى شراء دومين عبر روابطك.

---

## 9) مشاكل شائعة وحلولها

| المشكلة | الحل |
|---|---|
| `WHOIS` يعيد بيانات ناقصة على السحابة | المنفذ 43 محجوب — الكود يستخدم DoH تلقائياً، أو استخدم مزوّد WHOIS API |
| الباكند "ينام" على Render المجاني | ترقية الخطة أو استخدام cron ping كل 10 دقائق |
| بناء Flutter على `/storage/emulated/0` يفشل | المجلد `noexec` — انسخ المشروع إلى `$HOME` ثم ابنِ |
| `aapt2` يفشل على ARM64 | أضف `android.aapt2FromMavenOverride` في `gradle.properties` (انظر `docs/LOCAL_BUILD_ON_DEVICE.md`) |
| `font-subset` يفشل | أضف `--no-tree-shake-icons` |
| `Project with path ':path_provider_android' could not be found` | لا تضف `implementation project(':path_provider_android')` (صار Dart-only) |
| الحصص تُصفَّر عند إعادة تشغيل الباكند | طبيعي — التخزين في الذاكرة (المهمة #4 أعلاه) |

تفاصيل البناء على أندرويد/ARM64 موجودة كاملة في `docs/LOCAL_BUILD_ON_DEVICE.md`.

---

## 10) أوامر مرجعية سريعة

```bash
# الباكند
cd backend && uvicorn app.main:app --reload --port 8000

# اختبارات سريعة
curl http://localhost:8000/api/v1/health
curl http://localhost:8000/api/v1/info
curl http://localhost:8000/api/v1/stats

# Flutter
cd app && flutter pub get && flutter analyze && flutter run

# بناء إصدار
cd app && ./build_apk.sh https://api.yourdomain.com/api/v1 YOURTAG

# Docker
docker compose up --build

# الموقع
cd website && python3 -m http.server 5500
```

---

## 11) ترتيب قراءة بقية الأدلة

1. `README.md` — نظرة عامة
2. `docs/API_CONTRACT.md` — عقد الـ API الكامل
3. `docs/DEPLOYMENT.md` + `docs/DEPLOY_RENDER.md` — النشر
4. `docs/MONETIZATION.md` — خطة الربح
5. `docs/PLAY_STORE.md` — قائمة النشر على Google Play
6. `docs/LOCAL_BUILD_ON_DEVICE.md` — البناء على أندرويد/ARM64

---

## 12) النشر الكامل: GitHub + Render + بناء APK (خطوة بخطوة)

هذه هي الطريقة الموصى بها لأنك تملك حساب GitHub وحساب Render. لا تحتاج جهاز كمبيوتر قوياً — GitHub يبني الـ APK نيابة عنك.

### الخطوة 1 — أنشئ مستودعاً على GitHub

1. افتح [github.com/new](https://github.com/new).
2. الاسم: `DomainScoutPro` (أو أي اسم).
3. اختر **Private** إن أردت إخفاء الكود.
4. **لا** تضف README أو .gitignore (المشروع يحتويها).
5. اضغط **Create repository** وانسخ رابط المستودع.

### الخطوة 2 — ارفع المشروع

من جهاز الكمبيوتر داخل مجلد `DomainScoutPro`:

```bash
git init
git add .
git commit -m "DomainScout Pro v2.1.0"
git branch -M main
git remote add origin https://github.com/USERNAME/DomainScoutPro.git
git push -u origin main
```

> تأكد أن `app/android/key.properties` و`*.jks` و`app/build/` غير مرفوعة (`.gitignore` يستثنيها).

### الخطوة 3 — انشر الباكند على Render

1. افتح [dashboard.render.com](https://dashboard.render.com) وسجّل بحساب GitHub.
2. **New +** ← **Blueprint**.
3. اختر المستودع ← **Connect**.
4. Render يقرأ `render.yaml` ويعرض خدمة اسمها `domainscout-api` — اضغط **Apply**.
5. انتظر 3–6 دقائق حتى تصبح الحالة **Live**.
6. اختبر من المتصفح:
   ```
   https://domainscout-api.onrender.com/api/v1/health
   ```
   يجب أن يظهر JSON فيه `"status":"ok"`.

**مهم:** إذا كان الاسم `domainscout-api` محجوزاً، سيمنحك Render اسماً مختلفاً مثل `domainscout-api-x7k2`. انسخ الرابط الكامل — ستستخدمه في الخطوة 5.

> الخطة المجانية تُنيم الخدمة بعد 15 دقيقة خمول. أول طلب بعد النوم يستغرق ~60 ثانية، ولهذا رفعنا مهلة التطبيق إلى 75 ثانية.

### الخطوة 4 — شغّل بناء APK من GitHub Actions

1. في المستودع: تبويب **Actions**.
2. اختر **Build DomainScout Pro APK** ← **Run workflow**.
3. املأ:
   - **Backend base URL**: `https://domainscout-api.onrender.com/api/v1` (أو رابطك من الخطوة 3).
   - **Enable the local Pro test switch**: `true` للاختبار.
4. اضغط **Run workflow** وانتظر ~8–12 دقيقة.
5. بعد انتهاء المهمة، افتحها ← قسم **Artifacts** ← نزّل `DomainScoutPro-APKs`.
6. فك الضغط وثبّت `DomainScoutPro-arm64.apk` (معظم الهواتف الحديثة).

> لا تحتاج إلى بناء محلي ولا Android Studio. البناء يتم على خوادم GitHub.

### الخطوة 5 — اربط التطبيق بالخادم (بدون إعادة بناء)

1. افتح التطبيق ← **الإعدادات** ← قسم **الخادم**.
2. الصق رابط الباكند، مثال: `https://domainscout-api.onrender.com/api/v1`
3. اضغط **حفظ واختبار**.
4. يجب أن تظهر رسالة **«متصل بالخادم»** باللون الأخضر.
5. ارجع للرئيسية — مؤشر السحابة أعلى الشاشة يجب أن يصبح «الخادم متصل».

إن ظهر «تعذّر الاتصال»:
- تأكد من وجود `/api/v1` في نهاية الرابط.
- افتح الرابط في المتصفح؛ إن كان Render نائماً انتظر دقيقة وأعد المحاولة.
- تأكد أن الخدمة **Live** وليست **Failed**.

### الخطوة 6 — اختبر الميزات المدفوعة

**الإعدادات ← وضع الاختبار ← فعّل «تفعيل ميزات Pro للاختبار»**، ثم:

- لاحظ اختفاء الإعلانات من كل الشاشات.
- افتح شاشة Premium: ستظهر «الخطة الحالية: Pro» وزر الاشتراك معطّلاً.
- افحص دفعياً: الحصة المعروضة تصبح 500/يوم.
- كل ميزات الفحص الجماعي والمولّد والتحليلات تعمل.

للانتقال إلى الوضع الإنتاجي لاحقاً: أعد تشغيل الـ workflow مع `ENABLE_PRO_TEST=false`، واربط الدفع الحقيقي (Stripe/Paddle) عبر متغيرات `backend/.env`.

### الخطوة 7 — تحديث الموقع (اختياري)

عدّل `website/js/app.js` (أو `window.DS_API_BASE` في `index.html`) إلى رابط Render نفسه، ثم انشر مجلد `website/` على Cloudflare Pages أو Netlify.

### إعادة النشر لاحقاً

| ما غيّرته | ما تحتاجه |
|---|---|
| كود الباكند | `git push` — Render يعيد النشر تلقائياً |
| رابط الخادم فقط | غيّره من إعدادات التطبيق — بلا إعادة بناء |
| كود التطبيق | Actions ← Run workflow ← نزّل APK الجديد |
| إصدار جديد للمتجر | ارفع رقم الإصدار في `pubspec.yaml` و`build.gradle` ثم `flutter build appbundle` |

---

صُنع للتطوير والاستثمار — بالتوفيق 💼
