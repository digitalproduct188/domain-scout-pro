# 🚀 دليل النشر (Deployment)

## 1) نشر الباكند (FastAPI)

### الخيار A: Render.com (الأسهل — موصى به)
دليل مفصّل خطوة بخطوة: [`DEPLOY_RENDER.md`](DEPLOY_RENDER.md)

1. ارفع المشروع كاملاً إلى GitHub (يحتوي `render.yaml` جاهزاً).
2. في Render → **New +** → **Blueprint** → اختر المستودع → **Apply**.
3. Render يبني من `backend/Dockerfile` ويكشف `/api/v1/health`.
4. العنوان الافتراضي `https://domainscout-api.onrender.com/api/v1` مطابق
   لما هو مدمج في التطبيق والموقع، فلا حاجة لإعادة البناء.

### الخيار B: Railway / Fly.io
```bash
# Railway
railway init && railway up

# Fly.io
fly launch --name domain-scout-api
fly deploy
```

### الخيار C: Docker (أي سيرفر VPS)
```bash
cd backend
docker build -t domain-scout-api .
docker run -d -p 8000:8000 --env-file .env domain-scout-api
```

### الخيار D: VPS + systemd + Nginx + SSL
```ini
# /etc/systemd/system/domain-scout.service
[Unit]
Description=DomainScout Pro API
After=network.target

[Service]
User=www-data
WorkingDirectory=/var/www/domain-scout/backend
ExecStart=/var/www/domain-scout/backend/.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
Restart=always

[Install]
WantedBy=multi-user.target
```
ثمames Nginx كـ reverse proxy واستخدم `certbot` لشهادة SSL مجانية.

> ⚠️ تأكد أن مزوّد السحابة يسمح بالاتصال الخارج بمنفذ TCP 43 (WHOIS). إن لم يسمح، فالباكند يستخدم DNS-over-HTTPS تلقائياً كبديل.

---

## 2) نشر الموقع (Static)

الموقع لا يحتاج بناءً (vanilla HTML/CSS/JS). انشر مجلد `website/`:

| المنصة | الطريقة |
|---|---|
| **Netlify** | اسحب المجلد إلى Netlify Drop أو اربط GitHub (Build command فارغ، Publish dir = `website`) |
| **Vercel** | `vercel --cwd website` أو اربط المستودع مع Root Directory = `website` |
| **Cloudflare Pages** | اربط المستودع، Framework = None، Build = فارغ |
| **GitHub Pages** | انسخ محتوى `website/` إلى فرع `gh-pages` |

بعد النشر:
1. عدّل `API_BASE` في `js/app.js` إلى رابط الباكند (https).
2. عدّل `SITE_URL` في `sitemap.xml` و`robots.txt`.
3. أضف نطاقك المخصص + SSL من لوحة المنصة.
4. تأكد أن `ALLOWED_ORIGINS` في الباكند يحتوي على نطاق موقعك.

---

## 3) ربط التطبيق بالباكند

في `app/lib/config.dart`:
```dart
const String apiBaseUrl = 'https://domain-scout-api.onrender.com/api/v1';
```
ثم:
```bash
flutter build appbundle --release
```
الملف الناتج: `build/app/outputs/bundle/release/app-release.aab` — ارفعه إلى Google Play Console.

---

## 4) قائمة ما بعد النشر

- [ ] استبدال روابط الأفلييت بعلاماتك (`AFFILIATE_TAG`).
- [ ] إعداد AdMob IDs حقيقية وتفعيل «Data safety» في Play Console.
- [ ] إضافة Privacy Policy على الموقع ورابطها في Play Store.
- [ ] اختبار الباكند مع ضغط (rate limiting يعمل).
- [ ] مراقبة الاستخدام عبر `/api/v1/stats`.
