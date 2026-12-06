# نشر الإضافة على Chrome Web Store — دليل خطوة بخطوة

هذا الدليل يأخذك من **لا شيء** إلى إضافة منشورة ومثبّتة عند المستخدمين.
كل خطوة مكتوبة كأمر أو نقرة، وبعد كل خطوة يوجد **تحقّق** تتأكد به أن ما سبق
يعمل فعلاً قبل الانتقال للخطوة التالية.

```
الترتيب الإلزامي:
~~GitHub~~ ✅  →  ~~Render (الخادم)~~ ✅  →  ~~الموقع~~ ✅  →  ضبط الإضافة  →  الحساب (5$)  →  الرفع
```

> ⏱️ الوقت المتوقع: 60–90 دقيقة عمل + 1–3 أيام مراجعة من Google.
> 💵 التكلفة: 5$ مرة واحدة (حساب مطوّر) + استضافة مجانية (Render Free + GitHub Pages).

---

## 0) ما الجاهز وما الذي يحتاجك

| جاهز في المشروع | يحتاج منك |
|---|---|
| ~~كود الإضافة~~ ✅ | ~~حساب GitHub~~ ✅ |
| 12 اختباراً ناجحاً (`node test/node-harness.mjs`) | **حساب Render** (الخطوة التالية) |
| أيقونات 16/32/48/128 + أيقونة متجر | — (الموقع منشور على GitHub Pages) |
| 3 لقطات 1280×800 + بطاقتان ترويجيتان | حساب Google + 5$ |
| نصوص المتجر جاهزة (`extension/STORE_LISTING.md`) | — (البريد مضبوط: `kamilorig@gmail.com`) |
| سياسة خصوصية مزدوجة اللغة | — |
| سكربت تغليف ZIP | — |

---

## 1) رفع المشروع إلى GitHub — ✅ تم

المستودع منشور فعلاً:

- **الكود:** <https://github.com/digitalproduct188/domain-scout-pro>
- **الموقع (GitHub Pages):** <https://digitalproduct188.github.io/domain-scout-pro/>
- **صفحة الإضافة:** <https://digitalproduct188.github.io/domain-scout-pro/extension.html>

`.github/workflows/deploy-website.yml` ينشر `website/` تلقائياً عند كل push،
ويستبدل النطاق المؤقت `domainscoutpro.pages.dev` بنطاق Pages الحقيقي في
`canonical` و`og:image` و`sitemap.xml` و`robots.txt` — لا تحتاج تعديل هذه
الملفات يدوياً.

> إن أعدت إنشاء المستودع من الصفر: `git init -b main` ثم
> `git add . && git commit -m "..."` ثم
> `gh repo create domain-scout-pro --public --source=. --remote=origin --push`.
> `.gitignore` يستثني `app/apk/` و`dist/` و`.venv/` و`local.properties`،
> لذلك الحجم المرفوع ≈ 3 ميجابايت فقط.

**تحقّق:** `gh run list` يجب أن يُظهر `Deploy Website (GitHub Pages)` بحالة
`success`، و`curl -o /dev/null -w '%{http_code}' <رابط الموقع>` يعيد `200`.

---

## 2) نشر الخادم على Render — ✅ تم

1. [render.com](https://render.com) → سجّل بحساب GitHub.
2. **New +** → **Blueprint** → اختر المستودع → **Apply**.
3. Render يقرأ `render.yaml` وينشئ خدمة `domainscout-api` (Docker، منطقة Frankfurt، خطة Free).
4. انتظر 3–6 دقائق حتى تصبح الحالة **Live**.

**تحقّق (مهم جداً):**

```bash
curl -s https://domainscout-api.onrender.com/api/v1/health
# {"status":"ok","version":"2.1.0","timestamp":"..."}
```

اختبار تحليل حقيقي:

```bash
curl -s -X POST https://domainscout-api.onrender.com/api/v1/check \
  -H 'Content-Type: application/json' \
  -d '{"domain":"example.com","options":{"timeout":8,"do_tlds":false}}' | head -c 600
```

يجب أن يعود JSON فيه `"domain":"example.com"` و`"flip_score"` و`"status"`.

> أول طلب بعد 15 دقيقة خمول يستغرق ~30–60 ثانية (الخادم المجاني ينام).
> الإضافة تعرض «جارٍ إيقاظ الخادم…» أثناء ذلك، وهذا مقبول في المراجعة.

### ⚠️ خطأ وقع فعلاً عند أول نشر (لا تعده)

أول نشر خرج بـ `Exited with status 1` وبقي الاتصال معلّقاً، والسبب:

```
SettingsError: error parsing value for field "ALLOWED_ORIGINS"
json.decoder.JSONDecodeError: Expecting value: line 1 column 1 (char 0)
```

`pydantic-settings` يفكّ ترميز حقول `list[str]` كـ JSON **قبل** تشغيل الـ
validators، و`ALLOWED_ORIGINS=*` ليس JSON صالحاً. الحل المطبّق: الحقل صار
`str` والتحليل يتم في `Settings.cors_origins()` (يقبل `*` أو قائمة مفصولة
بفواصل أو مصفوفة JSON). ويوجد الآن
`.github/workflows/backend-check.yml` يشغّل `backend/scripts/smoke_test.py`
بنفس متغيرات Render على Python 3.11 لمنع تكرار الخطأ.

**ملاحظات إعداد (من `render.yaml`):**

| المتغير | القيمة | لماذا |
|---|---|---|
| `ALLOWED_ORIGINS` | `*` | يسمح للموقع و`chrome-extension://…` بالاتصال |
| `FREE_DAILY_QUOTA` | `100` | حصة يومية لكل IP — كافية للمراجعين |
| `AFFILIATE_TAG` | `YOURTAG` | **استبدله** بمعرّفك من Namecheap/Sedo قبل النشر |

---

## 3) نشر الموقع — ✅ تم عبر GitHub Pages

الموقع ثابت (HTML/CSS/JS)، ويعمل الآن على:

```
https://digitalproduct188.github.io/domain-scout-pro/
```

النشر آلي: أي push إلى `main` يعدّل شيئاً في `website/**` يشغّل
`.github/workflows/deploy-website.yml` وينشر المجلد. لا حاجة لأي إعداد يدوي
(تم تفعيل Pages بمصدر **GitHub Actions** مرة واحدة).

> ⚠️ **إذا ظهر 404 لكل الصفحات فجأة:** GitHub يكون قد عطّل Pages على المستودع
> (يحدث تلقائياً أحياناً). تحقّق وأعد التفعيل:
>
> ```bash
> curl -s -X POST -H "Authorization: Bearer $TOKEN" \
>   https://api.github.com/repos/digitalproduct188/domain-scout-pro/pages \
>   -d '{"build_type":"workflow"}'
> ```
>
> ثم أعد تشغيل الـ workflow. أضفنا `enablement: true` إلى `configure-pages`
> ليُصلح نفسه في المرات القادمة.

**Cloudflare Pages (موصى به كأساسي):** Workers & Pages → Create → Pages →
Connect to Git → اختَر المستودع → Framework: None،
Build command: `node website/scripts/set_site_url.mjs`،
Build output directory: `website` (أو Worker على `https://domain-scout-pro.digitalproduct188.workers.dev`).
الدليل الكامل: [`docs/DEPLOY_CLOUDFLARE_AR.md`](DEPLOY_CLOUDFLARE_AR.md).

**تحقّق:** افتح الرئيسية و`extension.html` و`privacy.html` — يجب أن تظهر بدون
أخطاء، وأن يعرض شريط الحالة «الخادم متصل · بيانات مباشرة» (أو «وضع العرض» إن
كان الخادم نائماً).

### بعد النشر: وحّد الروابط

| الملف | الحالة |
|---|---|
| `website/js/app.js` → `API_BASE` | ✅ `https://domainscout-api.onrender.com/api/v1` (افتراضي، لا تغيير) |
| `website/sitemap.xml` / `robots.txt` | ✅ يُعاد كتابتهما تلقائياً في الـ workflow |
| `website/extension.html` → `canonical` / `og:image` | ✅ يُعاد كتابتهما تلقائياً |
| `extension/lib/config.js` → `SITE_URL` | ✅ مضبوط على `https://domain-scout-pro.digitalproduct188.workers.dev` |
| `website/index.html` → `id="chromeStoreBtn"` | ⏳ رابط صفحة المتجر — بعد الموافقة |

> إن انتقلت إلى نطاق مخصص لاحقاً، غيّر `SITE_URL` في `extension/lib/config.js`
> وأعد بناء الحزمة، وحدّث `PAGES_URL` داخل الـ workflow (أو استبدل الـ sed
> بالنطاق الجديد).

---

## 4) ضبط الإضافة على عنوانك

ملفان يجب أن يشيرا إلى **نفس المضيف** وإلا فشل أول طلب:

| الملف | الثابت |
|---|---|
| `extension/manifest.json` | `host_permissions[0]` = `https://domainscout-api.onrender.com/*` |
| `extension/lib/config.js` | `DEFAULT_API_BASE` = `https://domainscout-api.onrender.com/api/v1` |

وحدّث أيضاً:

```js
// extension/lib/config.js
export const SITE_URL = 'https://<نطاق-موقعك>';   // بدل الرابط المؤقت
// PRIVACY_PAGE يبقى 'privacy.html' — إنها نسخة مضمَّنة داخل الحزمة وتعمل دون إنترنت.
```

واستبدل بريد الدعم الوهمي في `extension/privacy.html` و`options.html`:

```bash
cd extension
grep -rn "kamilorig@gmail.com" . --include=*.html --include=*.js
# يجب أن يظهر في privacy.html (عربي/إنجليزي) وSTORE_LISTING.md وoptions.html
# استبدل كل ظهور ببريدك الحقيقي
```

ثم أعد بناء الحزمة:

```bash
python3 scripts/package_extension.py
python3 scripts/verify_package.py
# → ../dist/domainscout-pro-extension-1.0.0.zip  (~46 KB)
```

**تحقّق محلي قبل الرفع (إلزامي):**

```bash
node test/node-harness.mjs          # يجب: 12/12 passed
```

وتركيب يدوي سريع:

- **كمبيوتر:** `chrome://extensions` → Developer mode → **Load unpacked** → اختر `extension/`.
- **أندرويد (Kiwi مثبّت على هذا الهاتف):** القائمة → Extensions → تحميل ملف
  `dist/domainscout-pro-extension-1.0.0.zip`.

افتح `https://example.com`، اضغط الأيقونة، وتأكد من ظهور: الدرجة، الحالة، القيمة،
المسجّل، الأيام المتبقية، وأزرار التسجيل/السوق/المراقبة.

---

## 5) إنشاء حساب مطوّر Chrome Web Store (5$)

1. افتح [chrome.google.com/webstore/devconsole](https://chrome.google.com/webstore/devconsole).
2. سجّل الدخول بحساب Google الذي تريده مالكاً للإضافة (لا تغيّره بعدها).
3. اقبل **Developer Agreement**.
4. ادفع **5$ مرة واحدة** (بطاقة أو محفظة Google Play — لا يتجدد).
5. أكمل التحقق:
   - **بريد إلكتروني مؤكَّد** على الحساب.
   - **التحقق بخطوتين (2FA)** على حساب Google — شرط أساسي للنشر.
   - **بيانات جهة الاتصال** في *Account → Contact information* (اسم + بريد).

> الحساب الجديد قد يحتاج حتى **24 ساعة** قبل قبول أول إرسال.

**تحقّق:** تظهر لك لوحة **Developer Dashboard** بزر «New item».

---

## 6) رفع الإضافة وملء البيانات

### 6.1 إنشاء العنصر ورفع ZIP

1. **New item** → اسحب `dist/domainscout-pro-extension-1.0.0.zip` → **Upload**.
2. انتظر انتهاء الفحص التلقائي (أخطاء المانيفست تظهر هنا فوراً).

### 6.2 الصفحة الرئيسية (Store listing)

كل النصوص جاهزة في **`extension/STORE_LISTING.md`** — افتحه وانسخ منه:

| الحقل | القيمة |
|---|---|
| Name | `DomainScout Pro — Domain Analyzer` |
| Short description | (128 حرفاً — منسوخ في الملف) |
| Category | Productivity |
| Language | English + **Add language → Arabic** |
| Homepage / Support | نطاق موقعك |
| Privacy policy | `https://<نطاقك>/privacy.html` |

الأصول:

| الأصل | الملف |
|---|---|
| أيقونة المتجر 128×128 | `extension/icons/store-icon-128.png` |
| لقطة 1 | `extension/store/screenshot-1-analyze.png` |
| لقطة 2 | `extension/store/screenshot-2-watchlist.png` |
| لقطة 3 | `extension/store/screenshot-3-arabic.png` |
| بطاقة صغيرة 440×280 | `extension/store/promo-440x280.png` |
| بانر 1400×560 | `extension/store/promo-1400x560.png` |

### 6.3 Privacy practices (القسم الذي يُرفض الإرسال بدونه)

انسخ الأجوبة حرفياً من قسم **«Data usage»** في `STORE_LISTING.md`:

- Website content: **✅ نعم** (اسم النطاق فقط).
- Web history: **❌ لا**.
- PII / financial / health / auth / location / user activity: **❌ لا**.
- البيع لأطراف ثالثة: **❌ لا**. الاستخدام لأغراض أخرى: **❌ لا**.
- فعّل مربع الشهادة.

### 6.4 تبرير الصلاحيات

لكل صلاحية حقل مستقل — انسخ الجملة المقابلة من `STORE_LISTING.md`:

- `activeTab`, `storage`, `contextMenus`, ونطاق الـ API.
- **Single purpose** و**Remote code: No** منسوختان هناك أيضاً.

### 6.5 Test instructions (تعليمات المراجع)

انسخ القسم 5 من `STORE_LISTING.md`. هذا الحقل يقلّل الرفض كثيراً لأنه يخبر
المراجع بالضبط ماذا يجرّب وماذا يرى.

### 6.6 الإرسال

**Submit for review** → تظهر الحالة **Pending review**.

---

## 7) أثناء المراجعة وبعدها

| الحالة | المدة النموذجية | ماذا تفعل |
|---|---|---|
| Pending review | 1–3 أيام (قد تصل إلى أسبوع) | لا شيء؛ لا تحدّث الحزمة |
| Published | فوراً | افتح رابط الإضافة |
| Rejected | — | اقرأ السبب، أصلح، ارفع إصداراً جديداً |

### بعد الموافقة (3 دقائق)

1. انسخ رابط الإضافة: `https://chromewebstore.google.com/detail/<id>`.
2. في `website/index.html` ضعه في `id="chromeStoreBtn"`.
3. في `website/extension.html` ضعه في `id="storeLink"` وفي زر القسم الأخير.
4. في `extension/lib/config.js` ضع `STORE_URL` (إن أضفته) وحدّث `SITE_URL`.
5. `git commit && git push` — الموقع يتحدث تلقائياً.

### كيف تنشر تحديثاً لاحقاً

1. ارفع `version` في `manifest.json` (مثلاً `1.0.1`).
2. `python3 scripts/package_extension.py` لإنتاج ZIP جديد.
3. Dashboard → العنصر → **Package** → **Upload new package** → **Submit for review**.

---

## 8) أسباب الرفض الشائعة — وكيف نتجنّبها عندنا

| سبب الرفض | الوقاية في هذا المشروع |
|---|---|
| «وظيفة غير واضحة» | عنوان ووصف صريحان + Single purpose مكتوبة |
| «صلاحيات زائدة» | `activeTab` فقط، بلا `<all_urls>`/`tabs`/`history` |
| «لا سياسة خصوصية» | صفحة منشورة + نسخة داخل الإضافة |
| «كود بعيد» | لا `eval` ولا سكربت خارجي ولا WASM |
| «اسم يوحي بارتباط بـ Google» | لا كلمة Google في الاسم أو الأيقونة |
| «الإضافة لا تعمل عند المراجع» | تعليمات اختبار + خادم حيّ + مؤشر إيقاظ |
| «لقطات لا تطابق الواجهة» | الصور مولّدة من نفس تصميم `popup.css` |

---

## 9) استكشاف الأخطاء

| العرض | السبب | الحل |
|---|---|---|
| `Upload` يرفض الملف | مجلد زائد أو ملف مفقود | ابنِ بـ `package_extension.py` فقط |
| «Manifest is not valid JSON» | فاصلة زائدة | `python3 -c "import json;json.load(open('manifest.json'))"` |
| الإضافة: «API not found» | رابط الخادم ناقص `/api/v1` | صحّح `DEFAULT_API_BASE` |
| «Network error» دائماً | `host_permissions` لا يطابق المضيف | وحّدهما |
| «Daily quota reached» | تجاوزت 100 طلب/يوم من IP | ارفع `FREE_DAILY_QUOTA` في Render |
| الخادم ينام كل 15 دقيقة | خطة Free | مقبول؛ أو ترقية Render Starter |
| «Permission was not granted» | رفض إذن المضيف المخصّص | أعد الحفظ واقبل الإذن |

---

## 10) قائمة تحقق نهائية قبل الضغط على Submit

- [ ] `curl .../api/v1/health` يعيد `{"status":"ok"}`
- [ ] `curl -X POST .../check` يعيد نتيجة حقيقية
- [ ] الموقع و`privacy.html` و`extension.html` تعمل على النطاق النهائي
- [ ] `node test/node-harness.mjs` → `12/12 passed`
- [ ] تركيب يدوي ناجح (Chrome أو Kiwi) + فحص نطاق + إضافة للمراقبة
- [ ] `DEFAULT_API_BASE` == `host_permissions`
- [x] بريد الدعم حقيقي ومُختبَر (`kamilorig@gmail.com`)
- [ ] ZIP مبني حديثاً (بدون `test/`, `scripts/`, `store/`)
- [ ] أيقونة 128 + 3 لقطات مرفوعة
- [ ] كل حقول Privacy practices مكتملة
- [ ] تبرير كل صلاحية مكتوب
- [ ] تعليمات الاختبار ملصقة
- [ ] **Submit for review**
