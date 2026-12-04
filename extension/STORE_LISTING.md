# Chrome Web Store — قائمة المتجر الجاهزة

> انسخ الحقول كما هي إلى لوحة تحكم Chrome Web Store.
> كل النصوص بالإنجليزية جاهزة للصق، ومعها ترجمة عربية للقائمة (Listing) عبر
> زر **Add language → Arabic** في اللوحة.

---

## 1. بيانات العنصر (Item)

| الحقل | القيمة |
|---|---|
| **Name** | `DomainScout Pro — Domain Analyzer` |
| **Short description** (≤132) | `Analyze any domain you visit: flip score, status, value estimate, registrar and a watchlist. Works with the DomainScout Pro API.` |
| **Category** | `Productivity` (بديل مقبول: `Developer Tools`) |
| **Primary language** | `English` |
| **Additional language** | `Arabic` |
| **Homepage URL** | `https://digitalproduct188.github.io/domain-scout-pro` (بعد نشر الموقع) |
| **Support URL** | `https://digitalproduct188.github.io/domain-scout-pro` |
| **Privacy policy URL** | `https://digitalproduct188.github.io/domain-scout-pro/privacy.html` |
| **Contact email** | `support@domainscoutpro.app` |

---

## 2. الوصف الطويل (Detailed description — English)

```
DomainScout Pro — Domain Analyzer shows you what any domain is really worth,
right from the tab you are already on.

Open any website, click the DomainScout Pro icon, and get a complete read on the
domain in seconds:

• Flip Score (0–100) — a single number for investment potential
• Status — Available, For Sale, Parked, Developed or Expired
• Estimated value range and confidence level
• Registrar, creation and expiry dates, days left
• One-click links to register the domain or buy it on the aftermarket
• Watchlist — save the domains you are considering and come back later
• Copy a ready-made sales pitch for outreach

Built for domain investors, SEO consultants, developers and anyone who spots a
good name in the wild and wants to know if it is worth chasing.

WHY DOMAINSCOUT PRO
• Works on every website — no account, no signup
• Arabic and English interface with full right-to-left support
• Fast: results are cached locally for 10 minutes, and the last result is shown
  even when you are offline
• Small and transparent: no analytics, no trackers, no ads, no remote code

HOW IT WORKS
The extension sends only the domain name you ask about to the DomainScout Pro
API, which combines public WHOIS, DNS and HTTP data into one readable card.
Nothing else leaves your browser. You can point the extension at your own server
from the Settings page.

PRIVACY
Read the full policy here: https://digitalproduct188.github.io/domain-scout-pro/privacy.html

DomainScout Pro is an independent tool. It is not affiliated with any registrar
or marketplace. Some registration links are affiliate links.
```

### الوصف الطويل — العربية

```
DomainScout Pro — محلّل النطاقات يعرض لك القيمة الحقيقية لأي نطاق، من التبويب
الذي تفتحه مباشرة.

افتح أي موقع، اضغط أيقونة الإضافة، واحصل في ثوانٍ على:

• درجة الاستثمار (0–100): رقم واحد يعبّر عن جدوى الاستثمار في النطاق
• الحالة: متاح، للبيع، مُوقَف، مطوّر، أو منتهٍ
• القيمة المتوقعة ونسبة الثقة
• المسجّل، تاريخ الإنشاء والانتهاء، والأيام المتبقية
• روابط بضغطة واحدة للتسجيل أو الشراء من السوق الثانوي
• قائمة مراقبة لحفظ النطاقات التي تدرسها والعودة إليها لاحقاً
• نسخ رسالة بيع جاهزة للتواصل

مصمّم للمستثمرين في النطاقات، ومستشاري SEO، والمطوّرين، وكل من يصادف اسماً
جيداً ويريد معرفة قيمته.

لماذا DomainScout Pro
• يعمل على أي موقع، بلا حساب ولا تسجيل
• واجهة عربية وإنجليزية بدعم كامل للاتجاه من اليمين لليسار
• سريع: النتائج تُحفظ محلياً 10 دقائق، وتُعرض آخر نتيجة عند انقطاع الشبكة
• صغير وشفّاف: بلا تحليلات، بلا متتبّعات، بلا إعلانات، وبلا كود بعيد

كيف يعمل
ترسل الإضافة اسم النطاق الذي تطلبه فقط إلى واجهة DomainScout Pro، التي تجمع
بيانات WHOIS/DNS/HTTP العامة في بطاقة واحدة مفهومة. لا يخرج من متصفحك شيء آخر.
ويمكنك توجيه الإضافة إلى خادمك الخاص من صفحة الإعدادات.

الخصوصية
السياسة الكاملة: https://digitalproduct188.github.io/domain-scout-pro/privacy.html
```

---

## 3. تبرير الصلاحيات (Permissions justification)

انسخ كل سطر في الحقل المقابل له في اللوحة:

| Permission | Justification (English) |
|---|---|
| `activeTab` | "Reads the URL of the active tab, and only after the user clicks the extension icon or a context-menu item, so we can analyze that domain. No browsing history is read." |
| `storage` | "Stores the user's settings (API URL, language), a 10-minute result cache and the user's watchlist locally on the device." |
| `contextMenus` | "Adds the 'Analyze this domain with DomainScout Pro' entry to the right-click menu so the user can check a selected domain." |
| `host_permissions: https://domainscout-api.onrender.com/*` | "The extension calls the DomainScout Pro analysis API to obtain WHOIS/DNS/HTTP data for the requested domain. This is the extension's single purpose." |
| `optional_host_permissions: https://*/*, http://localhost/*` | "Optional and requested at runtime only if the user chooses to point the extension at their own DomainScout Pro server in Settings. It is never requested by default." |

### Single purpose statement

```
Analyze the domain of the page or the selected text and display its investment
metrics (flip score, status, estimated value, registrar, expiry) plus a local
watchlist.
```

### Remote code

```
No. All JavaScript is bundled in the package. There is no eval, no remote script,
no WASM and no dynamic import of external files.
```

### Data usage (قسم Privacy practices)

| السؤال | الجواب |
|---|---|
| What data does the item collect? | **Website content** → *the domain name of the page you analyze* (not the page content). Nothing else. |
| Personally identifiable information | ❌ No |
| Health information | ❌ No |
| Financial and payment information | ❌ No |
| Authentication information | ❌ No |
| Personal communications | ❌ No |
| Location | ❌ No |
| Web history | ❌ No — we read only the active tab, only on click |
| User activity | ❌ No |
| Website content | ✅ Yes — the domain name only |
| Is the data sold to third parties? | ❌ No |
| Is it used for purposes unrelated to the item's single purpose? | ❌ No |
| Is it used to determine creditworthiness or for lending? | ❌ No |
| Certification | ✅ "I certify that my data usage complies with the Developer Program Policies" |

---

## 4. الأصول (Assets)

| الملف | الاستخدام |
|---|---|
| `icons/store-icon-128.png` | أيقونة المتجر 128×128 |
| `store/screenshot-1-analyze.png` | لقطة 1 — التحليل (1280×800) |
| `store/screenshot-2-watchlist.png` | لقطة 2 — قائمة المراقبة (1280×800) |
| `store/screenshot-3-arabic.png` | لقطة 3 — الواجهة العربية (1280×800) |
| `store/promo-440x280.png` | بطاقة ترويجية صغيرة (اختياري) |
| `store/promo-1400x560.png` | بانر كبير 1400×560 (اختياري) |
> الأصول مُولَّدة من نفس تصميم الواجهة عبر `scripts/make_store_assets.py`.
> إن غيّرت التصميم، أعد تشغيل السكربت.

---

## 5. تعليمات للمراجعين (Test instructions)

```
1. Install the extension and open any public website, e.g. https://example.com
2. Click the DomainScout Pro toolbar icon.
3. The popup analyzes the tab's domain through our HTTPS API and shows the score,
   status, value, registrar and expiry.
4. Press "Add to watchlist" to store it locally, then open the "Watchlist" tab at
   the bottom of the popup.
5. Optional: right-click any text containing a domain → "Analyze this domain with
   DomainScout Pro".
6. The API runs on a free hosting tier; if the first request is slow, the popup
   shows "Waking up the server…" and the result arrives within ~60 seconds.

No login, no account and no payment are needed to test any feature.
```

---

## 6. قائمة تحقق قبل الإرسال

- [ ] الحساب مفعّل ومدفوع (5$).
- [ ] الباكند حيّ: `curl https://domainscout-api.onrender.com/api/v1/health` → `{"status":"ok"}`.
- [ ] الموقع منشور وصفحة `privacy.html` تعمل.
- [ ] الشعار والأيقونة 128×128 مرفوعة.
- [ ] 3 لقطات 1280×800 مرفوعة.
- [ ] كل حقول Privacy practices مكتملة.
- [ ] كل صلاحية لها تبرير مكتوب.
- [ ] ZIP مبني بـ `python3 scripts/package_extension.py` (بدون مجلد `test/`).
- [ ] تجربة يدوية: فحص نطاق + إضافة للمراقبة + تغيير اللغة.
- [ ] الضغط على **Submit for review**.

---

## 7. أسباب الرفض الشائعة وكيف نتجنّبها

| السبب | الوقاية عندنا |
|---|---|
| «وظيفة غير واضحة / إضافة بسيطة جداً» | وصف واضح + قائمة مراقبة + روابط شراء + استخراج من النص المحدد |
| «صلاحيات واسعة» | `activeTab` فقط؛ لا `<all_urls>` ولا `tabs` |
| «لا توجد سياسة خصوصية» | صفحة منشورة داخل الإضافة وعلى الموقع |
| «كود بعيد» | لا `eval` ولا سكربت خارجي |
| «اسم مضلّل» | لا كلمة Google ولا ادعاء ارتباط رسمي |
| «سكرين شوت لا يطابق الواجهة» | الصور مولّدة من نفس التصميم |
| «الإضافة لا تعمل» | تعليمات اختبار + خادم يعمل + مؤشر إيقاظ |
