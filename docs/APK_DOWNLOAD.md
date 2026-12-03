# 📥 الحصول على APK جاهز — DomainScout Pro v2.1.0

## الطريقة الموصى بها: GitHub Actions (مجاناً، بدون كمبيوتر)

### 1) ارفع المشروع إلى GitHub

```bash
cd DomainScoutPro
git init
git add .
git commit -m "DomainScout Pro v2.1.0"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/DomainScoutPro.git
git push -u origin main
```

> استبدل `YOUR_USERNAME` باسم حسابك. تأكد أن `app/build/` و`key.properties` غير مرفوعة.

### 2) شغّل البناء

1. في المستودع: **Actions** ← **Build DomainScout Pro APK**.
2. اضغط **Run workflow** واملأ:
   - **Backend base URL**: رابط خدمة Render، مثل `https://domainscout-api.onrender.com/api/v1`.
   - **Enable the local Pro test switch**: `true` لاختبار الميزات المدفوعة.
3. **Run workflow** وانتظر 8–12 دقيقة.

> يمكنك أيضاً ضبط `API_BASE_URL` كـ Secret في **Settings ← Secrets and variables ← Actions**، وسيُستخدم تلقائياً إن تركت الحقل فارغاً.

### 3) نزّل وثبّت

من صفحة الـ workflow ← **Artifacts** ← `DomainScoutPro-APKs`:

| الملف | لمن |
|---|---|
| `DomainScoutPro-arm64.apk` | **معظم الهواتف الحديثة — ثبّت هذا** |
| `DomainScoutPro-armv7.apk` | أجهزة 32-bit القديمة |
| `DomainScoutPro-x86_64.apk` | المحاكيات |
| `DomainScoutPro-universal.apk` | ملف واحد لكل المعماريات (أكبر حجماً) |
| `DomainScoutPro-AAB` | النشر على Google Play |

افتح الـ APK على الهاتف ← اسمح بالتثبيت من مصادر غير معروفة ← ثبّت.

### 4) اربط الخادم من داخل التطبيق

**الإعدادات ← الخادم** ← الصق الرابط ← **حفظ واختبار**.

- لا تحتاج إعادة بناء عند تغيير الرابط.
- يجب أن ينتهي الرابط بـ `/api/v1`.
- إن كانت خدمة Render نائمة، أول طلب قد يستغرق ~60 ثانية.

### 5) فعّل ميزات Pro للاختبار

**الإعدادات ← وضع الاختبار ← «تفعيل ميزات Pro للاختبار»**.

- تختفي الإعلانات.
- شاشة Premium تعرض الخطة Pro.
- الحصة المعروضة 500/يوم.

للإنتاج: أعد البناء مع `ENABLE_PRO_TEST=false`.

---

## رابط تحميل دائم (اختياري)

```bash
git tag v2.1.0
git push origin v2.1.0
```

سيُنشئ الـ workflow Release تلقائياً بالـ APKs مرفقة بروابط دائمة.

---

## البناء المحلي (إن كان لديك Flutter + Android SDK)

```bash
cd app
flutter pub get
flutter build apk --release \
  --dart-define=API_BASE_URL=https://your-service.onrender.com/api/v1 \
  --dart-define=ENABLE_PRO_TEST=true
```

الناتج: `app/build/app/outputs/flutter-apk/app-release.apk`.

للبناء المنفصل حسب المعمارية:

```bash
flutter build apk --release --split-per-abi \
  --dart-define=API_BASE_URL=https://your-service.onrender.com/api/v1
```

---

## استكشاف الأخطاء

| المشكلة | الحل |
|---|---|
| «App not installed» | ثبّت نسخة ARM64، وتأكد من إلغاء تثبيت أي نسخة قديمة بنفس الحزمة |
| التطبيق يفتح ويظهر «تعذّر الاتصال» | الخادم غير منشور أو الرابط خاطئ — افتح الرابط في المتصفح وتأكد من `/api/v1` |
| 404 مع `x-render-routing: no-server` | خدمة Render بهذا الاسم غير موجودة — انشر الباكند أولاً |
| بطء أول طلب | خطة Render المجانية تنام بعد الخمول؛ انتظر دقيقة |
| فشل `flutter pub get` | استخدم Flutter stable حديث (3.24+) |
| فشل التوقيع للنشر | أضف `key.properties` (انظر `PLAY_STORE.md`) |
