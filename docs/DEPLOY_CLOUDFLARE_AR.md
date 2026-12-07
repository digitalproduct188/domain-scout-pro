# نشر الموقع على Cloudflare Pages — دليل قصير

الموقع ثابت (HTML/CSS/JS) ولا يحتاج خادماً، لذلك Cloudflare Pages هو الخيار
الأفضل: نطاق ترددي غير محدود، CDN عالمي، شهادة SSL تلقائية، ونطاق مخصص مجاني.

> **الوضع الحالي:** الموقع منشور كـ **Cloudflare Worker** على
> <https://domain-scout-pro.digitalproduct188.workers.dev/> (وليس Pages)، ويعمل: كل الأصول تُخدم 200، و`_headers` مطبّقة
> (`x-frame-options`, `permissions-policy`, `cache-control`).
> ملاحظة: Cloudflare يحوّل `/extension.html` → `/extension` (307) لأن
> `html_handling` الافتراضي يخفي اللاحقة — سلوك طبيعي ولا يؤثر على المستخدم.
>
> الموقع منشور أيضاً على GitHub Pages كنسخة احتياطية. كل منصة تعيد كتابة
> الروابط المطلقة (`canonical` / `og:image` / `sitemap` / `robots`) إلى نطاقها
> تلقائياً، فلا تتعارض النسختان.

---

## 1) إنشاء المشروع (مرة واحدة)

1. [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create**.
2. تبويب **Pages** → **Connect to Git** → اختر المستودع
   `digitalproduct188/domain-scout-pro` → **Begin setup**.
3. املأ الإعدادات **بالضبط**:

| الحقل | القيمة |
|---|---|
| Project name | `domain-scout-pro` (إن كان الاسم محجوزاً يضيف Cloudflare لاحقة، فيتغيّر النطاق) |
| Production branch | `main` |
| Framework preset | **None** |
| Build command | `node website/scripts/set_site_url.mjs` |
| Build output directory | `website` |
| Root directory | *(اتركه فارغاً)* |

4. **Environment variables** (اختياري لكن مُستحسن):

| المتغير | القيمة | متى تحتاجه |
|---|---|---|
| `SITE_URL` | `https://domain-scout-pro.pages.dev` | إذا اخترت اسم مشروع مختلفاً، أو ربطت نطاقاً مخصصاً |
| `NODE_VERSION` | `20` | لا تحتاجه عادةً (الافتراضي حديث) |

5. **Save and Deploy** → أول بناء يستغرق ~30 ثانية.

**النتيجة (Pages):** `https://domain-scout-pro.pages.dev`
**النتيجة (Worker):** `https://domain-scout-pro.<account>.workers.dev`

> إذا كان اسم المشروع محجوزاً، ستضيف Cloudflare لاحقة مثل
> `domain-scout-pro-a1b2.pages.dev`. حينها ضع الرابط الفعلي في `SITE_URL`
> ثم **Deployments → Retry deployment**، وإلا بقيت روابط `canonical` خاطئة.

---

## 2) التحقّق

```bash
base=https://domain-scout-pro.pages.dev
for p in / /extension.html /privacy.html /terms.html /sitemap.xml /robots.txt; do
  echo "$(curl -s -o /dev/null -w '%{http_code}' "$base$p") $p"
done

# يجب أن يعرض نطاق Cloudflare، لا github.io
curl -s "$base/extension.html" | grep -o 'rel="canonical" href="[^"]*"'
```

كل الصفحات يجب أن تعيد `200`، والـ `canonical` يبدأ بـ
`https://domain-scout-pro.pages.dev`.

---

## 3) النطاق المخصص (اختياري)

1. المشروع → **Custom domains** → **Set up a custom domain**.
2. أدخل النطاق (مثل `domainscoutpro.com`) → Cloudflare يضيف سجل CNAME تلقائياً
   إن كان النطاق على نفس الحساب.
3. بعد التفعيل: **Settings → Environment variables** → عدّل `SITE_URL` إلى
   `https://domainscoutpro.com` → **Deployments → Retry deployment**.

ثم حدّث الإضافة لتشير إلى النطاق الجديد:

```bash
# extension/lib/config.js
export const SITE_URL = 'https://domainscoutpro.com';
```

وأعد بناء الحزمة:

```bash
cd extension
python3 scripts/package_extension.py
python3 scripts/verify_package.py
```

---

## 4) التحديثات

كل `push` إلى `main` يعدّل شيئاً في `website/**` يشغّل بناءً جديداً تلقائياً.
لا حاجة لأي أمر يدوي. أما GitHub Pages فيبقى يعمل بالتوازي من
`.github/workflows/deploy-website.yml`.

---

## 5) الملفات التي تجعل النشر نظيفاً

| الملف | الوظيفة |
|---|---|
| `website/scripts/set_site_url.mjs` | يستبدل نطاق النشر في كل صفحات HTML و`sitemap.xml` و`robots.txt` (يقبل `SITE_URL` أو يستخدم الافتراضي) |
| `website/_headers` | رؤوس أمان + سياسة تخزين مؤقت (يقرأها Cloudflare تلقائياً) |
| `website/_redirects` | غير مستخدم حالياً (لا توجد روابط قديمة تحتاج تحويلاً) |

---

## 6) استكشاف الأخطاء

| العرض | السبب | الحل |
|---|---|---|
| البناء يفشل: `Cannot find module` | Build command يعمل من جذر المستودع | تأكد أنه `node website/scripts/set_site_url.mjs` وليس `node scripts/...` |
| 404 على كل الصفحات | Build output directory خطأ | يجب أن تكون `website` بالضبط |
| `canonical` يشير إلى `github.io` | `SITE_URL` غير مضبوط والاسم مختلف | اضبط `SITE_URL` ثم أعد النشر |
| `canonical` يشير إلى `*.pages.dev` على Worker | الافتراضي في السكربت لم يُحدَّث بعد النشر | غيّر `DEFAULT_SITE_URL` في `website/scripts/set_site_url.mjs` أو اضبط `SITE_URL` في لوحة Cloudflare |
| `/extension.html` يعيد 307 إلى `/extension` | `html_handling` الافتراضي في Workers | مقبول (يصل المستخدم إلى 200)؛ لإزالته اضبط `"html_handling": "none"` في `wrangler.jsonc` |
| الصفحة قديمة بعد النشر | كاش المتصفح | `_headers` يجبر `max-age=0` لملفات HTML؛ أعد التحميل بقوة |
| الموقع يعرض «وضع العرض» | خادم Render نائم | أول طلب يوقظه (30–60 ثانية) — هذا سلوك طبيعي للخطة المجانية |
| أي رابط غير موجود يعيد صفحة بيضاء بلا هوية | Worker لا يعرف `404.html` | في `wrangler.jsonc` ضع `"assets": { "directory": "./website", "not_found_handling": "404-page" }` ثم أعد النشر. GitHub Pages يخدم `404.html` تلقائياً |

---

## 7) لماذا ليس Vercel / Netlify؟

- **Vercel**: خطته المجانية للاستخدام غير التجاري فقط، وهذا موقع تجاري.
- **Netlify**: ممتاز (100GB/شهر) لكن حد النطاق الترددي أضيق من Cloudflare.
- **Render Static Site**: يعمل، لكنك تستخدم Render للـ API بالفعل؛ فصل الموقع
  يوزّع الحمل ويجنّبك انتظار إيقاظ الخادم عند فتح الصفحة.
