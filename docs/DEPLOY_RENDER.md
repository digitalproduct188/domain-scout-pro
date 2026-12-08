# نشر الخادم على Render (مجاناً)

هذا الدليل ينشر خادم DomainScout Pro على **Render** بالخطة المجانية، ثم يربط
التطبيق والموقع بالعنوان الناتج.

## قبل البدء

- حساب على [render.com](https://render.com) (يمكن التسجيل بحساب GitHub).
- المشروع مرفوع على GitHub.
- لا حاجة لبطاقة ائتمان في الخطة المجانية.

## الخطوة 1 — رفع المشروع إلى GitHub

```bash
cd DomainScoutPro
git init
git add .
git commit -m "DomainScout Pro: app + backend + website"
git branch -M main
git remote add origin https://github.com/<USERNAME>/domain-scout-pro.git
git push -u origin main
```

> إن كان المستودع موجوداً، يكفي `git add . && git commit && git push`.

## الخطوة 2 — إنشاء الخدمة في Render

**الطريقة الأسهل (Blueprint):**

1. Render Dashboard → **New +** → **Blueprint**.
2. اختر المستودع. Render يقرأ `render.yaml` تلقائياً.
3. اضغط **Apply** وانتظر انتهاء أول بناء (~3–5 دقائق).

**أو يدوياً:**

1. **New +** → **Web Service** → اختر المستودع.
2. الإعدادات:
   - **Runtime:** Docker
   - **Root Directory:** `backend`
   - **Dockerfile Path:** `backend/Dockerfile` (أو `Dockerfile` عند جعل الجذر `backend`)
   - **Plan:** Free
   - **Health Check Path:** `/api/v1/health`
3. **Create Web Service**.

## الخطوة 3 — التأكد من عمل الخادم

```bash
curl https://domainscout-api.onrender.com/api/v1/health
```

المتوقع:

```json
{"status":"ok","version":"2.2.0","timestamp":"2026-12-02T12:00:00Z"}
```

وجرّب فحصاً حقيقياً:

```bash
curl "https://domainscout-api.onrender.com/api/v1/domains/check?domain=example.com"
```

## الخطوة 4 — اسم النطاق

- اسم الخدمة الافتراضي في `render.yaml` هو `domainscout-api`، فيصبح العنوان:
  `https://domainscout-api.onrender.com/api/v1`
  وهذا **نفس العنوان المدمج في التطبيق والموقع**، فلا تحتاج إعادة بناء.
- إن كان الاسم محجوزاً، غيّره في Render ثم:
  - في الموقع: عدّل `API_BASE` في `website/js/app.js`، أو أضف قبل تحميله:
    ```html
    <script>window.DS_API_BASE = 'https://<اسمك>.onrender.com/api/v1';</script>
    ```
  - في التطبيق: **الإعدادات ← الخادم** ← الصق الرابط ← **حفظ واختبار**.
    لا تحتاج إعادة بناء. (أو ابنِ بـ `--dart-define=API_BASE_URL=...`)

## الخطوة 5 — متغيّرات البيئة

من **Environment** في لوحة Render:

| المتغيّر | القيمة |
|---|---|
| `ALLOWED_ORIGINS` | `*` (أو نطاق موقعك) |
| `AFFILIATE_TAG` | معرّف Namecheap/Sedo الخاص بك |
| `FREE_DAILY_QUOTA` | `100` |
| `PRO_DAILY_QUOTA` | `1000` |
| `PRO_API_KEYS` | مفاتيح Pro الحقيقية مفصولة بفواصل (اتركه فارغاً لتعطيل Pro) |
| `CACHE_TTL_SECONDS` | `3600` |

## ملاحظات الخطة المجانية

- الخدمة **تنام** بعد ~15 دقيقة بلا استخدام، وأول طلب بعد النوم يستغرق 30–60 ثانية.
  التطبيق يعرض رسالة خطأ واضحة، ويمكن إضافة شاشة "جارٍ إيقاظ الخادم…".
- 750 ساعة تشغيل شهرياً — كافية لخدمة واحدة تعمل باستمرار.
- الذاكرة 512MB، وهي كافية لهذا الخادم (الكاش داخلي في الذاكرة).

## بدائل

| المنصة | الملاحظة |
|---|---|
| **Fly.io** | `fly launch` من مجلد `backend`، ثم `fly deploy`؛ يحتاج بطاقة للتحقق |
| **Railway** | يقرأ `Dockerfile` مباشرة، 5$ رصيد شهري |
| **Koyeb** | خطة مجانية بلا نوم، لكن حدّ ذاكرة أصغر |

## بعد النشر

1. افتح التطبيق ← **الإعدادات ← الخادم** ← الصق عنوان Render ← **حفظ واختبار**.
2. انشر الموقع على GitHub Pages أو Netlify (مجلد `website/`) بعد تعديل `API_BASE` فيه.
3. لبناء APK جديد (اختياري): شغّل workflow **Build DomainScout Pro APK** من GitHub Actions.
