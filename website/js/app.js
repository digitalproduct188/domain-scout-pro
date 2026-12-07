/* ================================================================
   DomainScout Pro — front-end application (vanilla JS, no build)
   The site is multi-page: every widget below is optional and only
   initialised when its markup exists on the current page.
   ================================================================ */

/* >>> CONFIGURATION — change API_BASE to your production URL <<< */
/* Production backend (Render free tier). Override before loading app.js with:
   <script>window.DS_API_BASE = 'https://your-api.onrender.com/api/v1';</script>
   Local development: window.DS_API_BASE = 'http://localhost:8000/api/v1'. */
const API_BASE = window.DS_API_BASE || 'https://domainscout-api.onrender.com/api/v1';
/* DEMO_MODE = true  -> if the API is unreachable, clearly labelled sample data is shown.
   DEMO_MODE = false -> API errors are shown instead of sample data. */
const DEMO_MODE = true;
const REQUEST_TIMEOUT = 20000;
const BULK_LIMIT = 200;
/* ================================================================ */

const core = window.DSCore || {};

const I18N = {
  ar: {
    site_title: 'DomainScout Pro — ماسح النطاقات الذكي وتحليل فرص الربح',
    site_description: 'فحص نطاقات لحظي مع مصدر كل معلومة ووقتها، تقييم تقديري لفرصة الربح، ماسح دفعات ومولّد أسماء.',
    skip_to_content: 'تخطَّ إلى المحتوى',
    nav_home: 'الرئيسية', nav_checker: 'فحص نطاق', nav_bulk: 'الماسح الجماعي',
    nav_generator: 'مولّد الأسماء', nav_faq: 'الأسئلة الشائعة', nav_about: 'حول المنصة',
    nav_extension: 'إضافة كروم', nav_cta: 'افحص نطاقاً',
    a11y_primary_nav: 'التنقل الرئيسي', a11y_lang: 'اللغة', a11y_theme: 'تبديل المظهر',
    a11y_menu: 'فتح أو إغلاق القائمة', a11y_back_top: 'العودة إلى الأعلى',
    a11y_copy_domain: 'نسخ اسم النطاق',
    api_checking: 'جارٍ التحقق من الخادم…',
    api_online: 'الخادم متصل · بيانات مباشرة',
    api_demo: 'وضع العرض · بيانات تجريبية',

    home_kicker: 'بيانات عامة · بلا حسابات',
    home_title_1: 'افحص النطاق',
    home_title_2: 'قبل أن تدفع',
    home_sub: 'تقرير واحد يجمع WHOIS وDNS وHTTP، مع مصدر كل معلومة ووقت الفحص، ودرجة تقديرية لتقييم الفرصة. بلا تسجيل، وبلا وعود غير قابلة للتحقق.',
    home_cta_secondary: 'كيف تعمل؟',
    home_search_label: 'أدخل النطاق',
    home_search_placeholder: 'اكتب اسم النطاق… مثال: example.com',
    home_search_btn: 'افحص النطاق',
    home_example_label: 'جرّب:',
    home_visual_note: 'مثال توضيحي — ليست نتيجة حقيقية',
    visual_flip_score: 'درجة تقديرية',
    visual_example: 'مثال',
    trust_title: 'روابط مباشرة إلى مسجّلي وأسواق النطاقات',
    trust_note: 'لا توجد شراكة رسمية معلنة مع هذه الجهات؛ الروابط للاستخدام المباشر فقط.',

    home_tools_kicker: 'ثلاث أدوات',
    home_tools_title: 'اختر ما تحتاجه الآن',
    home_tools_sub: 'كل أداة في صفحة مستقلة، بنفس الحقول والحالات ورسائل الخطأ على الهاتف والكمبيوتر.',
    tool_check_title: 'فحص نطاق واحد',
    tool_check_desc: 'المسجّل، تواريخ التسجيل، خوادم DNS، رمز HTTP، ودرجة تقديرية — مع وقت الفحص.',
    tool_bulk_title: 'فحص دفعة نطاقات',
    tool_bulk_desc: 'حتى 200 نطاق. نبلّغ عن المكرر وغير الصالح، ثم نرتّب النتائج ونصدّرها CSV حقيقياً.',
    tool_gen_title: 'توليد أسماء',
    tool_gen_desc: 'اقتراحات من كلماتك المفتاحية. الاقتراح ليس فحص توفر — يمكنك تحليل أي اسم بنقرة.',
    tool_open: 'افتح الأداة',

    home_features_kicker: 'ما تفعله فعلاً',
    home_features_title: 'قدرات موجودة في الكود — لا قائمة أمنيات',
    home_features_sub: 'كل ما يلي منفّذ ويعمل؛ ما لم يُنفَّذ مذكور صراحة في صفحة «حول».',
    f1_title: 'WHOIS + DNS + HTTP',
    f1_desc: 'قراءة مباشرة لبيانات السجل عبر المنفذ 43، سجلات A/NS/MX، وطلب HTTP واحد لحالة الموقع.',
    f2_title: 'درجة فرصة تقديرية',
    f2_desc: 'حساب استدلالي من 0 إلى 100 يستخدم الامتداد وطول الاسم وعمر التسجيل والبيانات المتاحة. ليست تقييماً سوقياً.',
    f3_title: 'ماسح دفعات حتى 200',
    f3_desc: 'تحقق مستقل لكل نطاق، إبلاغ عن المكرر وغير الصالح، ترتيب وتصفية، وتصدير CSV للنتائج الحقيقية فقط.',
    f4_title: 'مولّد أسماء عربي/إنجليزي',
    f4_desc: 'أربعة أنماط مع تحويل صوتي للكلمات العربية، ودرجة تقديرية لكل اقتراح — دون ادعاء التوفر.',
    f5_title: 'قيمة تقديرية بثقة معلنة',
    f5_desc: 'نطاق سعري تقديري مع مستوى ثقة، ووسم واضح بأنه تقدير لا سعر بيع ولا نصيحة مالية.',
    f6_title: 'تطبيق وإضافة وAPI',
    f6_desc: 'تطبيق Flutter وإضافة Manifest V3 وواجهة REST موثّقة. قائمة المراقبة محلية، والمزامنة اختيارية بمفتاح API.',

    home_method_kicker: 'الشفافية أولاً',
    home_method_title: 'كيف نتعامل مع ما لا نعرفه',
    home_method_sub: 'الفرق بين «بيانات مقروءة» و«تقدير» و«غير متاح» ظاهر في الواجهة، لا مخفي في التفاصيل.',
    m1_title: 'لكل معلومة مصدر',
    m1_desc: 'بيانات التسجيل من WHOIS، والامتدادات من DNS، وحالة الصفحة من HTTP. يظهر وقت الفحص مع النتيجة.',
    m2_title: 'التقديري يبقى تقديرياً',
    m2_desc: 'درجة الفرصة والقيمة السعرية موسومتان «تقديري». لا نعرض أسعار مبيعات أو كلمات مفتاحية لا نملك مصدرها.',
    m3_title: 'لا نخمّن التوفر',
    m3_desc: 'عندما يحجب المسجّل البيانات نعرض Unknown. التوفر لحظة الفحص فقط، ويجب تأكيده لدى المسجّل قبل الدفع.',

    ext_eyebrow: 'إضافة المتصفح', ext_title: 'افحص أي نطاق وأنت تتصفّح',
    ext_sub: 'ثبّت إضافة DomainScout Pro في كروم، واضغط الأيقونة على أي موقع لترى الدرجة التقديرية والحالة والمسجّل — دون مغادرة الصفحة.',
    ext_b1: 'نتيجة كاملة بضغطة واحدة على أي موقع',
    ext_b2: 'قائمة مراقبة محلية للنطاقات التي تدرسها',
    ext_b3: 'واجهة عربية وإنجليزية بدعم كامل لليمين لليسار',
    ext_b4: 'بلا حسابات، بلا متتبّعات، بلا إعلانات',
    ext_cta: 'تحميل الإضافة', ext_more: 'تفاصيل الإضافة',
    ext_note: 'مجانية · Manifest V3 · تعمل على Chrome وEdge وBrave وKiwi (Firefox يحتاج حزمة منفصلة)',

    faq_eyebrow: 'أسئلة شائعة', faq_title: 'أسئلة بإجابات صريحة',
    faq_sub: 'بدون وعود تسويقية: هذه حدود المنصة كما هي في الكود.',
    faq_contact: 'راسلنا', faq_more: 'كل الأسئلة الشائعة',
    q1: 'هل أحتاج حساباً لتجربة المنصة؟',
    a1: 'لا. لا يوجد تسجيل أو دخول على الموقع. الحصة المجانية تُحسب على الخادم لكل عنوان IP، ولا نحفظ ملفاً تعريفياً للاستخدام.',
    q2: 'كيف تُحسب درجة الفرصة؟',
    a2: 'درجة استدلالية من 0 إلى 100 مبنية على الامتداد وطول الاسم وعمر التسجيل وبيانات WHOIS/DNS المتاحة. هي أداة ترتيب، وليست تقييماً سوقياً ولا ضماناً للربح.',
    q3: 'هل يمكنني فحص عدة نطاقات دفعة واحدة؟',
    a3: 'نعم، حتى 200 نطاق في الطلب. يُحذف المكرر ويُبلّغ عنه، ويُستبعد غير الصالح ويُعدّ. التصدير CSV متاح للنتائج الحقيقية فقط.',
    q4: 'ماذا يحدث إذا كان الخادم غير متصل؟',
    a4: 'يعرض الموقع بيانات تجريبية موسومة بوسم ثابت «بيانات تجريبية»، ويمكنك إعادة المحاولة. لا تُعامَل هذه البيانات على أنها فحص حقيقي.',
    q5: 'هل بيانات WHOIS دقيقة؟',
    a5: 'نقرأ WHOIS وقت الفحص من خادم السجل. بعض المسجّلين يحجبون البيانات، ولذلك نعرض Unknown بدل التخمين. قد تتأخر بعض السجلات أو تكون غير مكتملة.',
    q6: 'كيف تعمل روابط التسجيل والأفلييت؟',
    a6: 'تُبنى روابط المسجّل والسوق من اسم النطاق. إن ضُبط AFFILIATE_TAG في بيئة الخادم يُضاف الوسم، وإلا يظهر الرابط بدونه. لا ندّعي شراكة مع أي جهة.',
    q7: 'هل تضمنون أن النطاق «متاح»؟',
    a7: 'لا. التوفر نتيجة لحظة الفحص وقد يتغير قبل التسجيل. أكّد الحالة لدى المسجّل قبل الدفع. لا نعرض «متاح» إذا لم نتحقق.',
    q8: 'هل توجد خطط مدفوعة؟',
    a8: 'لا توجد خطط مدفوعة قابلة للشراء حالياً، ولا صفحة أسعار ولا دفع. كل الأدوات الحالية متاحة ضمن الحصة المجانية، وأي تغيير سيُعلن قبل تفعيله.',
    q9: 'أين تُحفظ قائمة المراقبة وسجل البحث؟',
    a9: 'لا يوجد سجل بحث على الموقع. قائمة المراقبة محلية في التطبيق والإضافة، ويمكن مزامنتها اختيارياً على الخادم بمفتاح API؛ وبدون مفتاح لا تُرسل.',
    q10: 'كيف أعرف مصدر كل معلومة؟',
    a10: 'كل نتيجة تعرض وقت الفحص وقائمة المصادر: WHOIS لبيانات التسجيل، DNS للامتدادات وخوادم الأسماء، HTTP لحالة الصفحة وعنوانها. الحقول التقديرية موسومة «تقديري».',
    q11: 'ما حدود الاستخدام؟',
    a11: 'الحصة المجانية 100 طلب فحص يومياً لكل IP، والحصة الاحترافية 1,000 عند استخدام مفتاح API صالح. حد الدفعة 200 نطاق، وحد نص الاستخراج 200,000 حرف.',
    q12: 'هل تبيعون بياناتي؟',
    a12: 'لا. تُرسل النطاقات التي تفحصها إلى الخادم لإجراء الفحص فقط، ولا نبيع بيانات شخصية. راجع سياسة الخصوصية للتفاصيل.',

    home_final_kicker: 'ابدأ بفحص واحد',
    home_final_title: 'قرار الشراء يبدأ ببيانات واضحة',
    home_final_sub: 'افحص النطاق، راجع المصادر والوقت، وتأكد من التوفر لدى المسجّل قبل الدفع.',
    home_final_cta: 'افحص نطاقك الأول',
    home_final_note: 'مجاني ضمن الحصة اليومية · بدون تسجيل · النتائج تقديرية',

    check_page_title: 'فحص نطاق — DomainScout Pro',
    check_page_desc: 'فحص WHOIS وDNS وHTTP لنطاق واحد، مع مصدر كل معلومة ووقت الفحص ودرجة تقديرية.',
    checker_eyebrow: 'أداة مباشرة', checker_title: 'افحص نطاقاً واحداً',
    checker_sub: 'أدخل الاسم لتحصل على بيانات التسجيل وحالة الصفحة ودرجة تقديرية — مع توضيح المصدر ووقت الفحص.',
    checker_input_label: 'اسم النطاق', checker_placeholder: 'مثال: example.com',
    checker_btn: 'ابدأ الفحص', checker_tlds: 'فحص الامتدادات الأخرى أيضاً',
    checker_hint: 'النتائج مباشرة من الخادم. عند انقطاع الاتصال تظهر بيانات تجريبية موسومة بوضوح.',
    res_label_domain: 'النطاق', res_label_score: 'درجة الفرصة', res_label_registrar: 'المسجّل',
    res_label_created: 'تاريخ الإنشاء', res_label_expires: 'تاريخ الانتهاء',
    res_label_days: 'الأيام المتبقية', res_label_http: 'رمز الاستجابة', res_label_title: 'عنوان الصفحة',
    res_label_redirect: 'إعادة توجيه إلى', res_label_emails: 'رسائل التواصل',
    res_label_tlds: 'امتدادات محجوزة', res_label_value: 'القيمة التقديرية',
    res_label_checked: 'آخر فحص', res_label_confidence: 'الثقة في التقدير',
    res_pitch_title: 'رسالة بيع جاهزة', res_copy_pitch: 'نسخ',
    res_sources_label: 'المصادر',
    res_sources_value: 'WHOIS (التسجيل) · DNS (الامتدادات) · HTTP (حالة الموقع)',
    estimate_badge: 'تقديري',
    estimate_note: 'درجة الفرصة والقيمة السعرية تقديريتان وليستا نصيحة مالية. لا نضمن بيعاً أو ربحاً.',
    availability_note: 'التوفر لحظة الفحص فقط وقد يتغير قبل التسجيل. أكّد الحالة لدى المسجّل قبل الدفع.',
    check_disclaimer: 'لا تُعرض بيانات كلمات مفتاحية أو أسعار مبيعات أو شهادات مستخدمين لأننا لا نملك مصدراً موثوقاً لها.',
    aff_register: 'سجّل النطاق', aff_market: 'اعرضه في السوق', aff_trademark: 'فحص العلامة التجارية',

    bulk_page_title: 'فحص دفعة نطاقات — DomainScout Pro',
    bulk_page_desc: 'فحص حتى 200 نطاق مع تحقق مستقل، إبلاغ عن المكرر وغير الصالح، تصفية وترتيب وتصدير CSV.',
    bulk_eyebrow: 'إنتاجية أعلى', bulk_title: 'افحص قائمة نطاقات',
    bulk_sub: 'الصق القائمة، وسنبلّغك بما قُبل وما تكرّر وما استُبعد قبل إرسال أي طلب.',
    bulk_label: 'قائمة النطاقات', bulk_placeholder: 'aihub.com\nsmarttech.io\nnovadomain.net',
    bulk_tlds: 'فحص الامتدادات البديلة', bulk_btn: 'تشغيل الماسح',
    bulk_hint: 'يفصل بين النطاقات سطر جديد أو فاصلة أو مسافة. يمكنك لصق نص يحتوي روابط وبريداً إلكترونياً.',
    bulk_limit_note: 'الحد الأقصى 200 نطاق فريد في الطلب الواحد. الزائد يُستبعد ويُبلّغ عنه، ولا يُرسَل.',
    bulk_report_valid: '{count} نطاق صالح',
    bulk_report_duplicates: '{count} مكرر (حُذف)',
    bulk_report_invalid: '{count} غير صالح (استُبعد)',
    bulk_report_truncated: '{count} فوق الحد (استُبعد)',
    bulk_report_total: 'من أصل {count} مدخلاً',
    bulk_summary_title: 'ملخص النتائج', bulk_total: 'الإجمالي', bulk_available: 'متاح',
    bulk_for_sale: 'للبيع', bulk_parked: 'موقوف', bulk_developed: 'مطوّر',
    bulk_expired: 'منتهي', bulk_avg: 'متوسط الدرجة', bulk_export: 'تصدير CSV',
    bulk_export_all: 'تصدير كل النتائج',
    bulk_filter_status: 'تصفية بالحالة', bulk_filter_all: 'كل الحالات',
    bulk_search_label: 'بحث في النتائج', bulk_search_placeholder: 'ابحث باسم النطاق…',
    bulk_showing: 'عرض {shown} من {total}', bulk_count: 'نطاق',
    bulk_rows_empty: 'لا توجد نتائج مطابقة للتصفية الحالية.',
    bulk_empty: 'أدخل نطاقات أعلاه لعرض النتائج هنا.',
    th_domain: 'النطاق', th_status: 'الحالة', th_score: 'الدرجة', th_tier: 'التصنيف',
    th_registrar: 'المسجّل', th_expires: 'الانتهاء', th_action: 'إجراء',
    row_check: 'تحليل',
    sort_asc: 'مرتّب تنازلياً — اضغط للتصاعدي', sort_desc: 'مرتّب تصاعدياً — اضغط للتنازلي',
    bulk_privacy_note: 'تُرسل أسماء النطاقات فقط إلى الخادم لإجراء الفحص، ولا يُرسل نص القائمة كاملاً.',

    gen_page_title: 'مولّد أسماء النطاقات — DomainScout Pro',
    gen_page_desc: 'اقتراحات أسماء من كلماتك المفتاحية مع درجة تقديرية، دون ادعاء التوفر. حلّل أي اقتراح بنقرة.',
    gen_eyebrow: 'الإلهام يبدأ هنا', gen_title: 'مولّد أسماء النطاقات',
    gen_sub: 'أدخل الكلمات واختر الامتدادات والأسلوب. النتيجة اقتراحات، وليست تأكيداً للتوفر.',
    gen_keywords_label: 'الكلمات المفتاحية', gen_keywords_placeholder: 'tech, ai, smart',
    gen_tlds_label: 'الامتدادات', gen_style_label: 'الأسلوب',
    style_brandable: 'اسم تجاري مبتكر', style_short: 'قصير ومباشر',
    style_keyword: 'مركّز على الكلمة', style_premium: 'فخم واحترافي',
    gen_btn: 'ولّد الأسماء',
    gen_hint: 'اضغط «تحليل» على أي اقتراح لفحص توفرِه فعلياً في صفحة الفحص.',
    gen_disclaimer: 'الاقتراح ≠ متاح. لا نعرف حالة التسجيل حتى تفحص الاسم. الدرجة المعروضة تقديرية لبنية الاسم فقط.',
    gen_copy: 'نسخ', gen_analyze: 'تحليل', gen_score_label: 'درجة تقديرية',
    gen_unverified: 'غير متحقق من توفره',
    gen_empty: 'ستظهر الأسماء المقترحة هنا بعد التوليد.',
    gen_count_suffix: 'اسم مقترح',

    about_page_title: 'حول المنصة — DomainScout Pro',
    about_page_desc: 'ما يفعله DomainScout Pro فعلاً، ومصادر بياناته، وحدوده المعروفة، وما لم يُنفَّذ بعد.',
    about_kicker: 'بلا مبالغة',
    about_title: 'ما هذه المنصة، وما ليست',
    about_sub: 'أداة بحث نطاقات وليست وسيطاً مالياً أو مسجّلاً. هذه صفحة الحدود والمنهجية.',
    about_p1: 'DomainScout Pro موقع وتطبيق وإضافة متصفح لفحص النطاقات. يجمع بيانات WHOIS وDNS وHTTP في تقرير واحد، ويضيف درجة فرصة وقيمة سعرية تقديرية ورسالة بيع قابلة للتعديل.',
    about_p2: 'الموقع ثابت (HTML/CSS/JS)، والخادم FastAPI، والتطبيق Flutter، والإضافة Manifest V3. لا يوجد تسجيل حسابات، ولا ملفات تعريفية، ولا متتبّعات إعلانية.',
    about_sources_title: 'مصادر البيانات ووقتها',
    about_sources_p: 'بيانات التسجيل تُقرأ من خادم WHOIS الخاص بالامتداد عبر TCP/43، وسجلات A/NS/MX عبر DNS، وحالة الصفحة عبر طلب HTTP واحد. يُرفق وقت الفحص بكل نتيجة. عند فشل مصدر أو حجبه نعرض Unknown أو فراغاً بدل التخمين.',
    about_limits_title: 'حدود معروفة',
    about_limits_p: 'لا نقدّم بيانات كلمات مفتاحية أو أسعار مبيعات أو تقييمات مستخدمين. لا نضمن توفر نطاق أو ربحاً. القيمة السعرية تقديرية، وقد يحجب المسجّل بيانات WHOIS. الحصص تُحسب في ذاكرة كل نسخة خادم، وقد تختلف قليلاً أثناء النشر.',
    about_accounts_title: 'الحسابات والبيانات',
    about_accounts_p: 'لا حسابات ولا تسجيل دخول. قائمة المراقبة محلية في التطبيق والإضافة، ويمكن مزامنتها اختيارياً بمفتاح API. الحصة المجانية 100 طلب فحص يومياً لكل IP. راجع سياسة الخصوصية.',
    about_contact_title: 'التواصل',
    about_contact_p: 'للأسئلة أو الإبلاغ عن خطأ في نتيجة:',
    about_faq_link: 'اقرأ الأسئلة الشائعة',

    faq_page_title: 'الأسئلة الشائعة — DomainScout Pro',
    faq_page_desc: 'إجابات صريحة عن الحسابات والحصص ودقة البيانات والتوفر والتقديرات والمدفوعات.',

    nf_page_title: 'الصفحة غير موجودة — DomainScout Pro',
    nf_title: 'هذه الصفحة غير موجودة',
    nf_sub: 'الرابط قد يكون قديماً أو مكتوباً خطأً. يمكنك المتابعة من إحدى هذه الصفحات:',
    nf_home: 'الرئيسية', nf_check: 'فحص نطاق', nf_faq: 'الأسئلة الشائعة',

    demo_pitch_subject: 'عرض لشراء نطاق {domain}',
    demo_pitch_body: 'مرحباً، لاحظت أن نطاق {domain} قد يكون مناسباً لمشروعك. هو اسم قصير وواضح بامتداد مميز، ويمكن نقله إليك بسهولة. أخبرني إن كنت مهتماً.',
    msg_copied: 'تم النسخ إلى الحافظة', msg_copy_failed: 'تعذر النسخ، حاول مرة أخرى',
    msg_enter_domain: 'أدخل اسم نطاق للمتابعة', msg_invalid_domain: 'صيغة النطاق غير صحيحة — جرّب مثالاً مثل example.com',
    msg_checking: 'جارٍ فحص النطاق…', msg_check_failed: 'تعذر الفحص. تحقق من اتصال الخادم وحاول مجدداً.',
    msg_demo_result: 'تعذر الاتصال بالخادم — البيانات المعروضة تجريبية.',
    msg_rate_limited: 'تجاوزت حصة الاستخدام. انتظر قليلاً ثم حاول مجدداً.',
    msg_bulk_empty: 'أدخل نطاقاً صالحاً واحداً على الأقل',
    msg_bulk_done: 'تم فحص {count} نطاقاً',
    msg_bulk_failed: 'تعذر إكمال الفحص الجماعي — تم استخدام بيانات تجريبية.',
    msg_bulk_truncated: 'تم فحص أول {count} نطاق فقط (الحد {limit}).',
    msg_export_empty: 'لا توجد نتائج حقيقية لتصديرها بعد', msg_csv_done: 'تم تنزيل ملف CSV',
    msg_gen_empty: 'أدخل كلمة مفتاحية واحدة على الأقل', msg_gen_no_tld: 'اختر امتداداً واحداً على الأقل',
    msg_gen_done: 'تم توليد {count} اسم مقترح', msg_gen_failed: 'تعذر التوليد — تم استخدام بيانات تجريبية.',
    msg_waking: 'الخادم يستيقظ الآن (قد يستغرق حتى دقيقة)…',
    msg_lang_switched: 'تم تغيير اللغة إلى العربية',
    msg_no_affiliate: 'رابط غير متوفر بعد',
    msg_filter_no_results: 'لا توجد نتائج مطابقة.',
    demo_note: 'بيانات تجريبية — الخادم غير متاح حالياً. هذه النتائج ليست فحصاً حقيقياً.',
    status_available: 'متاح', status_for_sale: 'للبيع', status_parked: 'موقوف',
    status_developed: 'مطوّر', status_expired: 'منتهي', status_unknown: 'غير معروف', status_invalid: 'غير صالح',
    tier_gem: 'جوهرة مميزة', tier_strong: 'فرصة قوية', tier_good: 'فرصة جيدة',
    tier_fair: 'متوسط', tier_weak: 'ضعيف',
    confidence_high: 'عالية', confidence_medium: 'متوسطة', confidence_low: 'منخفضة',
    footer_about: 'أداة بحث نطاقات: WHOIS وDNS وHTTP، مع مصادر ووقت الفحص وتقديرات موسومة. لا حسابات ولا وعود ربح.',
    footer_product: 'المنتج', footer_resources: 'المصادر', footer_company: 'الموقع',
    footer_docs: 'التوثيق', footer_api: 'حالة API', footer_about_us: 'حول المنصة',
    footer_contact: 'تواصل معنا', footer_privacy: 'سياسة الخصوصية', footer_terms: 'الشروط والأحكام',
    footer_rights: 'جميع الحقوق محفوظة.',
    footer_disclaimer: 'الأدوات لأغراض البحث فقط. الدرجات والقيم تقديرية وليست نصيحة مالية. لا نضمن توفر النطاق؛ أكّد الحالة لدى المسجّل قبل الدفع. بعض الروابط قد تكون أفلييت.'
  },
  en: {
    site_title: 'DomainScout Pro — smart domain scanner and flip research',
    site_description: 'Live domain checks with the source and timestamp of every fact, an estimated flip score, bulk scanning and a name generator.',
    skip_to_content: 'Skip to content',
    nav_home: 'Home', nav_checker: 'Domain check', nav_bulk: 'Bulk scanner',
    nav_generator: 'Name generator', nav_faq: 'FAQ', nav_about: 'About',
    nav_extension: 'Chrome extension', nav_cta: 'Check a domain',
    a11y_primary_nav: 'Primary navigation', a11y_lang: 'Language', a11y_theme: 'Toggle theme',
    a11y_menu: 'Open or close the menu', a11y_back_top: 'Back to top',
    a11y_copy_domain: 'Copy domain name',
    api_checking: 'Checking the server…',
    api_online: 'Server online · live data',
    api_demo: 'Demo mode · sample data',

    home_kicker: 'Public data · no accounts',
    home_title_1: 'Check the domain',
    home_title_2: 'before you pay',
    home_sub: 'One report combining WHOIS, DNS and HTTP, with the source and time of every fact plus an estimated opportunity score. No signup, no unverifiable promises.',
    home_cta_secondary: 'How it works',
    home_search_label: 'Enter a domain',
    home_search_placeholder: 'Type a domain… e.g. example.com',
    home_search_btn: 'Check domain',
    home_example_label: 'Try:',
    home_visual_note: 'Illustrative example — not a real result',
    visual_flip_score: 'Estimated score',
    visual_example: 'Example',
    trust_title: 'Direct links to registrars and domain marketplaces',
    trust_note: 'No official partnership with these companies is claimed; the links are provided for direct use.',

    home_tools_kicker: 'Three tools',
    home_tools_title: 'Pick what you need',
    home_tools_sub: 'Each tool has its own page, with the same fields, states and error messages on phone and desktop.',
    tool_check_title: 'Check one domain',
    tool_check_desc: 'Registrar, registration dates, DNS servers, HTTP status and an estimated score — with the check time.',
    tool_bulk_title: 'Check a list',
    tool_bulk_desc: 'Up to 200 domains. We report duplicates and invalid entries, then sort and export a real CSV.',
    tool_gen_title: 'Generate names',
    tool_gen_desc: 'Suggestions from your keywords. A suggestion is not an availability check — analyse any name in one click.',
    tool_open: 'Open tool',

    home_features_kicker: 'What it actually does',
    home_features_title: 'Capabilities that exist in the code — not a wish list',
    home_features_sub: 'Everything below is implemented and working; anything missing is stated plainly on the About page.',
    f1_title: 'WHOIS + DNS + HTTP',
    f1_desc: 'Direct registry lookups over TCP port 43, A/NS/MX records, and one HTTP request for the site status.',
    f2_title: 'Estimated opportunity score',
    f2_desc: 'A heuristic 0–100 score using the TLD, name length, registration age and available data. It is not a market valuation.',
    f3_title: 'Bulk scanner up to 200',
    f3_desc: 'Independent validation per domain, duplicate/invalid reporting, sorting, filtering, and CSV export for real results only.',
    f4_title: 'Arabic/English name generator',
    f4_desc: 'Four styles with transliteration for Arabic keywords and an estimated score per suggestion — no availability claim.',
    f5_title: 'Estimated value with confidence',
    f5_desc: 'A price range estimate with a stated confidence level, clearly labelled as an estimate, not a sale price or financial advice.',
    f6_title: 'App, extension and API',
    f6_desc: 'A Flutter app, a Manifest V3 extension and a documented REST API. The watchlist is local; syncing is optional with an API key.',

    home_method_kicker: 'Transparency first',
    home_method_title: 'How we handle what we do not know',
    home_method_sub: 'The difference between measured data, an estimate and unavailable data is visible in the UI, not buried in the details.',
    m1_title: 'Every fact has a source',
    m1_desc: 'Registration data comes from WHOIS, extensions from DNS, page status from HTTP. The check time is shown with the result.',
    m2_title: 'Estimates stay estimates',
    m2_desc: 'The opportunity score and price range are labelled “estimate”. We do not show sales prices or keyword data without a real source.',
    m3_title: 'We do not guess availability',
    m3_desc: 'When a registrar hides its data we show Unknown. Availability is a point-in-time result and must be confirmed with the registrar before paying.',

    ext_eyebrow: 'Browser extension', ext_title: 'Check any domain while you browse',
    ext_sub: 'Install the DomainScout Pro extension for Chrome, then click the toolbar icon on any site to see the estimated score, status and registrar without leaving the page.',
    ext_b1: 'A full read on any website in one click',
    ext_b2: 'A local watchlist for the domains you are considering',
    ext_b3: 'Arabic and English interface with full right-to-left support',
    ext_b4: 'No accounts, no trackers, no ads',
    ext_cta: 'Download extension', ext_more: 'Extension details',
    ext_note: 'Free · Manifest V3 · Works on Chrome, Edge, Brave and Kiwi (Firefox needs a separate build)',

    faq_eyebrow: 'FAQ', faq_title: 'Straight answers',
    faq_sub: 'No marketing promises: these are the platform limits as implemented.',
    faq_contact: 'Contact us', faq_more: 'All frequently asked questions',
    q1: 'Do I need an account to try it?',
    a1: 'No. There is no signup or login on the site. The free quota is counted server-side per IP address and no usage cookie is stored.',
    q2: 'How is the opportunity score calculated?',
    a2: 'It is a heuristic 0–100 score based on the TLD, name length, registration age and available WHOIS/DNS data. It is a ranking aid, not a market valuation or a profit guarantee.',
    q3: 'Can I scan multiple domains at once?',
    a3: 'Yes, up to 200 domains per request. Duplicates are removed and reported, invalid entries are excluded and counted. CSV export is available for real results only.',
    q4: 'What if the server is offline?',
    a4: 'The site shows sample data with a permanent “sample data” notice, and you can retry. That data is never presented as a real check.',
    q5: 'Is WHOIS data accurate?',
    a5: 'We read WHOIS at check time from the registry server. Some registrars redact their data, so we show Unknown instead of guessing. Some records are delayed or incomplete.',
    q6: 'How do registration and affiliate links work?',
    a6: 'Registrar and marketplace links are built from the domain name. If AFFILIATE_TAG is configured in the server environment it is appended; otherwise the plain link is shown. No partnership is claimed.',
    q7: 'Do you guarantee a domain is available?',
    a7: 'No. Availability is a point-in-time result and can change before registration. Confirm the status with the registrar before paying. We never show “available” without a real check.',
    q8: 'Are there paid plans?',
    a8: 'There are no purchasable paid plans yet, no pricing page and no checkout. Every current tool is available within the free quota, and any change will be announced before it is enabled.',
    q9: 'Where are the watchlist and search history stored?',
    a9: 'There is no search history on the site. The watchlist is local in the app and extension, and can optionally sync to the server with an API key; without a key nothing is sent.',
    q10: 'How do I know where each fact comes from?',
    a10: 'Every result shows the check time and its sources: WHOIS for registration data, DNS for extensions and nameservers, HTTP for page status and title. Estimated fields are labelled “estimate”.',
    q11: 'What are the usage limits?',
    a11: 'The free quota is 100 check requests per day per IP; the Pro quota is 1,000 with a valid API key. Bulk is capped at 200 domains and extraction text at 200,000 characters.',
    q12: 'Do you sell my data?',
    a12: 'No. Domains you check are sent to the server only to perform the check, and we do not sell personal data. See the privacy policy for details.',

    home_final_kicker: 'Start with one check',
    home_final_title: 'A buying decision starts with clear data',
    home_final_sub: 'Check the domain, review the sources and the timestamp, and confirm availability with the registrar before paying.',
    home_final_cta: 'Check your first domain',
    home_final_note: 'Free within the daily quota · No signup · Estimates, not guarantees',

    check_page_title: 'Domain check — DomainScout Pro',
    check_page_desc: 'WHOIS, DNS and HTTP for one domain, with the source and check time of every fact and an estimated score.',
    checker_eyebrow: 'Live tool', checker_title: 'Check one domain',
    checker_sub: 'Enter a name to get registration data, page status and an estimated score — with sources and check time made explicit.',
    checker_input_label: 'Domain name', checker_placeholder: 'e.g. example.com',
    checker_btn: 'Start check', checker_tlds: 'Also check other extensions',
    checker_hint: 'Results come live from the API. If the server is unreachable, clearly labelled sample data is shown.',
    res_label_domain: 'Domain', res_label_score: 'Opportunity score', res_label_registrar: 'Registrar',
    res_label_created: 'Created', res_label_expires: 'Expires', res_label_days: 'Days left',
    res_label_http: 'HTTP code', res_label_title: 'Page title', res_label_redirect: 'Redirects to',
    res_label_emails: 'Contact emails', res_label_tlds: 'Taken extensions', res_label_value: 'Estimated value',
    res_label_checked: 'Checked', res_label_confidence: 'Estimate confidence',
    res_pitch_title: 'Ready-to-send pitch', res_copy_pitch: 'Copy',
    res_sources_label: 'Sources',
    res_sources_value: 'WHOIS (registration) · DNS (extensions) · HTTP (site status)',
    estimate_badge: 'estimate',
    estimate_note: 'The opportunity score and price range are estimates and not financial advice. No sale or profit is guaranteed.',
    availability_note: 'Availability is a point-in-time result and may change before registration. Confirm with the registrar before paying.',
    check_disclaimer: 'Keyword data, sales prices and user reviews are not shown because we have no reliable source for them.',
    aff_register: 'Register domain', aff_market: 'List on marketplace', aff_trademark: 'Trademark search',

    bulk_page_title: 'Bulk domain check — DomainScout Pro',
    bulk_page_desc: 'Check up to 200 domains with independent validation, duplicate/invalid reporting, filtering, sorting and CSV export.',
    bulk_eyebrow: 'More productive', bulk_title: 'Check a list of domains',
    bulk_sub: 'Paste your list; we tell you what was accepted, duplicated or excluded before sending any request.',
    bulk_label: 'Domain list', bulk_placeholder: 'aihub.com\nsmarttech.io\nnovadomain.net',
    bulk_tlds: 'Check alternative extensions', bulk_btn: 'Run scanner',
    bulk_hint: 'Separate domains with a new line, comma or space. You can also paste text containing URLs and emails.',
    bulk_limit_note: 'The limit is 200 unique domains per request. Anything above that is excluded and reported, not sent.',
    bulk_report_valid: '{count} valid domains',
    bulk_report_duplicates: '{count} duplicate (removed)',
    bulk_report_invalid: '{count} invalid (excluded)',
    bulk_report_truncated: '{count} over the limit (excluded)',
    bulk_report_total: 'out of {count} entries',
    bulk_summary_title: 'Result summary', bulk_total: 'Total', bulk_available: 'Available',
    bulk_for_sale: 'For sale', bulk_parked: 'Parked', bulk_developed: 'Developed',
    bulk_expired: 'Expired', bulk_avg: 'Avg. score', bulk_export: 'Export CSV',
    bulk_export_all: 'Export all results',
    bulk_filter_status: 'Filter by status', bulk_filter_all: 'All statuses',
    bulk_search_label: 'Search results', bulk_search_placeholder: 'Search a domain…',
    bulk_showing: 'Showing {shown} of {total}', bulk_count: 'domains',
    bulk_rows_empty: 'No results match the current filter.',
    bulk_empty: 'Enter some domains above to see results here.',
    th_domain: 'Domain', th_status: 'Status', th_score: 'Score', th_tier: 'Tier',
    th_registrar: 'Registrar', th_expires: 'Expires', th_action: 'Action',
    row_check: 'Analyse',
    sort_asc: 'Sorted descending — click for ascending', sort_desc: 'Sorted ascending — click for descending',
    bulk_privacy_note: 'Only the domain names are sent to the server for checking; the pasted list itself is not sent.',

    gen_page_title: 'Domain name generator — DomainScout Pro',
    gen_page_desc: 'Name suggestions from your keywords with an estimated score, without claiming availability. Analyse any suggestion in one click.',
    gen_eyebrow: 'Ideas start here', gen_title: 'Domain name generator',
    gen_sub: 'Enter keywords and pick extensions and a style. The output is suggestions, not an availability confirmation.',
    gen_keywords_label: 'Keywords', gen_keywords_placeholder: 'tech, ai, smart',
    gen_tlds_label: 'Extensions', gen_style_label: 'Style',
    style_brandable: 'Brandable', style_short: 'Short & direct',
    style_keyword: 'Keyword-focused', style_premium: 'Premium',
    gen_btn: 'Generate names',
    gen_hint: 'Press “Analyse” on any suggestion to actually check its availability on the check page.',
    gen_disclaimer: 'Suggestion ≠ available. We do not know the registration status until the name is checked. The score is an estimate of the name structure only.',
    gen_copy: 'Copy', gen_analyze: 'Analyse', gen_score_label: 'Estimated score',
    gen_unverified: 'Availability not verified',
    gen_empty: 'Suggested names will appear here after generating.',
    gen_count_suffix: 'suggestions',

    about_page_title: 'About — DomainScout Pro',
    about_page_desc: 'What DomainScout Pro actually does, its data sources, known limits and what is not implemented yet.',
    about_kicker: 'No exaggeration',
    about_title: 'What this platform is, and what it is not',
    about_sub: 'A domain research tool, not a broker or a registrar. This page documents the limits and the method.',
    about_p1: 'DomainScout Pro is a website, an app and a browser extension for domain research. It combines WHOIS, DNS and HTTP data in one report and adds an estimated opportunity score, an estimated price range and an editable sales pitch.',
    about_p2: 'The site is static (HTML/CSS/JS), the API is FastAPI, the app is Flutter and the extension is Manifest V3. There are no accounts, no tracking cookies and no ad trackers.',
    about_sources_title: 'Data sources and timing',
    about_sources_p: 'Registration data is read from the registry WHOIS server over TCP/43, A/NS/MX records over DNS, and page status through one HTTP request. The check time is attached to every result. When a source fails or is redacted we show Unknown or an empty value instead of guessing.',
    about_limits_title: 'Known limits',
    about_limits_p: 'We do not provide keyword data, sales prices or user reviews. We do not guarantee domain availability or profit. The price range is an estimate, and registrars may redact WHOIS data. Quotas are counted in each server instance memory and can differ slightly during a deploy.',
    about_accounts_title: 'Accounts and data',
    about_accounts_p: 'No accounts and no login. The watchlist is local in the app and extension and can optionally sync with an API key. The free quota is 100 check requests per day per IP. See the privacy policy.',
    about_contact_title: 'Contact',
    about_contact_p: 'For questions or to report a wrong result:',
    about_faq_link: 'Read the FAQ',

    faq_page_title: 'FAQ — DomainScout Pro',
    faq_page_desc: 'Straight answers about accounts, quotas, data accuracy, availability, estimates and payments.',

    nf_page_title: 'Page not found — DomainScout Pro',
    nf_title: 'This page does not exist',
    nf_sub: 'The link may be old or mistyped. You can continue from one of these pages:',
    nf_home: 'Home', nf_check: 'Domain check', nf_faq: 'FAQ',

    demo_pitch_subject: 'Offer for {domain}',
    demo_pitch_body: 'Hi, I noticed {domain} could be a great fit for your project. It is a short, memorable name with a strong extension, and I can transfer it to you quickly. Let me know if you are interested.',
    msg_copied: 'Copied to clipboard', msg_copy_failed: 'Could not copy — please try again',
    msg_enter_domain: 'Enter a domain name to continue', msg_invalid_domain: 'Invalid domain format — try example.com',
    msg_checking: 'Checking domain…', msg_check_failed: 'Check failed. Verify the server connection and try again.',
    msg_demo_result: 'Server unreachable — the data shown is sample data.',
    msg_rate_limited: 'You reached the usage quota. Wait a moment and try again.',
    msg_bulk_empty: 'Enter at least one valid domain',
    msg_bulk_done: 'Scanned {count} domains',
    msg_bulk_failed: 'Bulk scan could not complete — using sample data instead.',
    msg_bulk_truncated: 'Only the first {count} domains were checked (limit {limit}).',
    msg_export_empty: 'No real results to export yet', msg_csv_done: 'CSV file downloaded',
    msg_gen_empty: 'Enter at least one keyword', msg_gen_no_tld: 'Select at least one extension',
    msg_gen_done: 'Generated {count} suggestions', msg_gen_failed: 'Generation failed — using sample data.',
    msg_waking: 'Waking the server… this can take up to a minute.',
    msg_lang_switched: 'Language switched to English',
    msg_no_affiliate: 'Link not available yet',
    msg_filter_no_results: 'No matching results.',
    demo_note: 'Sample data — the server is offline. These results are not a real check.',
    status_available: 'Available', status_for_sale: 'For sale', status_parked: 'Parked',
    status_developed: 'Developed', status_expired: 'Expired', status_unknown: 'Unknown', status_invalid: 'Invalid',
    tier_gem: 'Premium Gem', tier_strong: 'Strong Flip', tier_good: 'Good Deal',
    tier_fair: 'Fair', tier_weak: 'Low Potential',
    confidence_high: 'high', confidence_medium: 'medium', confidence_low: 'low',
    footer_about: 'A domain research tool: WHOIS, DNS and HTTP with sources, check time and labelled estimates. No accounts, no profit promises.',
    footer_product: 'Product', footer_resources: 'Resources', footer_company: 'Site',
    footer_docs: 'Documentation', footer_api: 'API status', footer_about_us: 'About',
    footer_contact: 'Contact', footer_privacy: 'Privacy policy', footer_terms: 'Terms of service',
    footer_rights: 'All rights reserved.',
    footer_disclaimer: 'Tools are for research only. Scores and values are estimates and not financial advice. Availability is not guaranteed; confirm with the registrar before paying. Some links may be affiliate links.'
  }
};

/* ---------- State ---------- */
const state = {
  lang: (typeof localStorage !== 'undefined' && localStorage.getItem('ds-lang') === 'en') ? 'en' : 'ar',
  apiOnline: false,
  lastResult: null,
  bulkResults: [],
  bulkSortAsc: false,
  bulkFilterText: '',
  bulkFilterStatus: 'all',
  suggestions: [],
  demo: { result: false, bulk: false, gen: false },
  gaugeCircle: 2 * Math.PI * 82
};

const $ = (id) => document.getElementById(id);
const has = (id) => !!$(id);
const t = (key, vars) => {
  let str = (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
  if (vars) Object.keys(vars).forEach((k) => { str = str.split('{' + k + '}').join(vars[k]); });
  return str;
};

/* ---------- Toast ---------- */
function toast(message, type = 'info') {
  const root = $('toastRoot');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('class', 'icon');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', type === 'error' ? '#i-close' : '#i-check');
  icon.appendChild(use);
  const span = document.createElement('span');
  span.textContent = message;
  el.append(icon, span);
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(8px)'; setTimeout(() => el.remove(), 300); }, 3600);
}

/* ---------- Theme ---------- */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem('ds-theme', theme); } catch (_) { /* private mode */ }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#070e1d' : '#f4f7fd');
  const btn = $('themeToggle');
  if (btn) btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
}
function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem('ds-theme'); } catch (_) { /* ignore */ }
  applyTheme(saved === 'light' || saved === 'dark' ? saved : 'dark');
  const btn = $('themeToggle');
  if (btn) btn.addEventListener('click', () => {
    applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });
}

/* ---------- Language ---------- */
function applyLanguage(lang) {
  state.lang = lang === 'en' ? 'en' : 'ar';
  const rtl = state.lang === 'ar';
  document.documentElement.lang = state.lang;
  document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  if (document.body) {
    document.body.setAttribute('dir', rtl ? 'rtl' : 'ltr');
    document.body.setAttribute('lang', state.lang);
  }
  try { localStorage.setItem('ds-lang', state.lang); } catch (_) { /* ignore */ }
  const titleKey = document.body && document.body.dataset.pageTitle;
  document.title = t(titleKey || 'site_title');
  const descKey = document.body && document.body.dataset.pageDesc;
  const desc = document.querySelector('meta[name="description"]');
  if (desc && descKey) desc.setAttribute('content', t(descKey));
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel)); });
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    const active = btn.dataset.lang === state.lang;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  if (state.lastResult) renderResult(state.lastResult, true);
  if (state.bulkResults.length) renderBulkTable(state.bulkResults);
  if (state.suggestions.length) renderSuggestions(state.suggestions);
  ['result', 'bulk', 'gen'].forEach((kind) => { if (state.demo[kind]) setDemoNote(kind, true); });
  updateApiStatus();
}
function initLanguage() {
  document.querySelectorAll('.lang-btn').forEach((btn) => btn.addEventListener('click', () => {
    if (btn.dataset.lang !== state.lang) {
      applyLanguage(btn.dataset.lang);
      toast(t('msg_lang_switched'), 'success');
    }
  }));
}

/* ---------- API helper ---------- */
async function api(path, options = {}) {
  const timeout = Number(options.timeout) || REQUEST_TIMEOUT;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(API_BASE + path, {
      method: options.method || 'GET',
      headers: options.body ? { 'Content-Type': 'application/json' } : {},
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal
    });
    let data = null;
    try { data = await res.json(); } catch (_) { data = null; }
    if (!res.ok) {
      const error = new Error((data && data.detail) || ('HTTP ' + res.status));
      error.status = res.status;
      throw error;
    }
    return data;
  } finally { clearTimeout(timer); }
}

function updateApiStatus() {
  const el = $('apiStatus');
  if (!el) return;
  el.textContent = t(state.apiOnline ? 'api_online' : 'api_demo');
  if (el.parentElement) el.parentElement.classList.toggle('is-demo', !state.apiOnline);
}
async function checkHealth() {
  if (!has('apiStatus')) return;
  try {
    const data = await api('/health', { timeout: 20000 });
    state.apiOnline = !!(data && (data.status === 'ok' || data.version));
  } catch (_) { state.apiOnline = false; }
  updateApiStatus();
}

/* ---------- Utilities (thin wrappers around js/core.js) ---------- */
const normalizeDomain = (raw) => core.normalizeDomain(raw);
const isValidDomain = (d) => core.isValidDomain(d);
const statusSlug = (s) => core.statusSlug(s);
const formatDate = (value) => core.formatDate(value, state.lang);
const formatDateTime = (value) => (core.formatDateTime ? core.formatDateTime(value, state.lang) : core.formatDate(value, state.lang));
const esc = (str) => String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function localStatus(status) {
  const key = String(status || '').toLowerCase().replace(/\s+/g, '_');
  return I18N[state.lang]['status_' + key] ? t('status_' + key) : (status || '—');
}
function localTier(tier, score) {
  const map = {
    'premium gem': 'tier_gem', 'strong flip': 'tier_strong', 'good deal': 'tier_good',
    'fair': 'tier_fair', 'low potential': 'tier_weak', 'جوهرة مميزة': 'tier_gem',
    'فرصة قوية': 'tier_strong', 'فرصة جيدة': 'tier_good', 'متوسط': 'tier_fair'
  };
  const key = map[String(tier || '').toLowerCase().trim()];
  if (key) return t(key);
  if (tier) return tier;
  if (score >= 80) return t('tier_gem');
  if (score >= 65) return t('tier_strong');
  if (score >= 50) return t('tier_good');
  if (score >= 35) return t('tier_fair');
  return t('tier_weak');
}
function localConfidence(confidence) {
  const key = core.confidenceKey(confidence);
  return key ? t('confidence_' + key) : '—';
}
function setText(id, value) { const el = $(id); if (el) el.textContent = value && String(value).trim() ? String(value) : '—'; }
function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/* Persistently mark fabricated fallback data, so it is never mistaken for a
   real WHOIS/DNS result. Toasts disappear; this notice stays on screen. */
function setDemoNote(kind, on) {
  state.demo[kind] = !!on;
  const ids = { result: 'resDemoNote', bulk: 'bulkDemoNote', gen: 'genDemoNote' };
  const el = $(ids[kind]);
  if (!el) return;
  el.hidden = !on;
  el.textContent = on ? t('demo_note') : '';
}

/* ---------- Sample data (always labelled) ---------- */
function demoResult(rawDomain) {
  const domain = normalizeDomain(rawDomain) || 'example.com';
  const h = hashString(domain);
  const statuses = ['Available', 'For Sale', 'Parked', 'Developed', 'Expired'];
  const status = statuses[h % statuses.length] === 'Available' && h % 3 === 0 ? 'For Sale' : statuses[h % statuses.length];
  const registrars = ['Namecheap, Inc.', 'GoDaddy.com, LLC', 'Cloudflare, Inc.', 'Google LLC', 'Gandi SAS'];
  const score = 38 + (h % 60);
  const year = 2010 + (h % 9);
  const tld = domain.split('.').pop();
  return {
    id: h.toString(16).slice(0, 8), domain,
    status,
    note: status === 'Available' ? 'No active website detected; registration may be possible.' : 'Active registration detected with public WHOIS data.',
    http_code: status === 'Available' ? '—' : String([200, 301, 403, 503][h % 4]),
    title: status === 'Developed' ? domain.split('.')[0].replace(/^./, (c) => c.toUpperCase()) + ' — Official Site' : '',
    registrar: registrars[h % registrars.length],
    created: year + '-0' + (1 + h % 9) + '-' + String(1 + h % 27).padStart(2, '0'),
    expires: (2027 + h % 4) + '-0' + (1 + h % 9) + '-' + String(1 + h % 27).padStart(2, '0'),
    days_left: String(40 + h % 900),
    redirect_to: h % 4 === 0 ? 'https://' + domain.split('.')[0] + '.io' : '',
    emails: h % 3 === 0 ? 'info@' + domain : '',
    tlds_taken: h % 2 === 0 ? ['.com', '.net'] : ['.io'],
    flip_score: score,
    flip_tier: score >= 80 ? 'Premium Gem' : score >= 65 ? 'Strong Flip' : score >= 50 ? 'Good Deal' : 'Fair',
    estimated_value: '$' + (500 + (h % 18) * 150).toLocaleString() + ' - $' + (1200 + (h % 26) * 250).toLocaleString(),
    confidence: h % 3 === 0 ? 'high' : 'medium',
    register_url: 'https://www.namecheap.com/domains/registration/results/?domain=' + domain,
    market_url: 'https://www.sedo.com/domains-for-sale/?search=' + domain,
    trademark_url: 'https://tmsearch.uspto.gov/search/search-information',
    pitch: { subject: t('demo_pitch_subject', { domain }), body: t('demo_pitch_body', { domain }) },
    checked_at: new Date().toISOString(),
    demo: true
  };
}

/* ---------- Loading states ---------- */
function setLoading(which, on) {
  const map = {
    result: ['resultCard', 'resultSkeleton'],
    bulk: ['bulkTableWrap', 'bulkSkeleton'],
    gen: ['genResults', 'genSkeleton']
  };
  const pair = map[which];
  if (!pair) return;
  const content = $(pair[0]), skeleton = $(pair[1]);
  if (on) {
    if (content) content.hidden = true;
    if (skeleton) skeleton.hidden = false;
    if (which === 'bulk' && $('bulkEmpty')) $('bulkEmpty').hidden = true;
    if (which === 'gen') {
      if ($('genEmpty')) $('genEmpty').hidden = true;
      if ($('genResultHead')) $('genResultHead').hidden = true;
    }
  } else if (skeleton) skeleton.hidden = true;
}
function showError(id, message) {
  const el = $(id);
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
}
function clearError(id) { const el = $(id); if (el) { el.hidden = true; el.textContent = ''; } }

/* ---------- Single check ---------- */
async function runCheck(rawDomain, options = {}) {
  const domain = normalizeDomain(rawDomain);
  if (!domain) { toast(t('msg_enter_domain'), 'error'); return null; }
  if (!isValidDomain(domain)) { toast(t('msg_invalid_domain'), 'error'); return null; }
  if (has('domainInput')) $('domainInput').value = domain;
  const quiet = !!options.quiet;
  if (!quiet) setLoading('result', true);
  clearError('checkError');
  let result;
  /* Render can take 30-60s to wake from idle: warn instead of failing early. */
  const waking = setTimeout(() => { if (!quiet) toast(t('msg_waking'), 'info'); }, 6000);
  try {
    result = await api('/check', { method: 'POST', body: { domain, options: { timeout: 8, do_tlds: !!options.do_tlds } }, timeout: 75000 });
    state.apiOnline = true; updateApiStatus();
    setDemoNote('result', false);
  } catch (e) {
    state.apiOnline = false; updateApiStatus();
    if (e && (e.status === 429 || e.status === 422)) {
      setLoading('result', false);
      showError('checkError', (e.status === 429 ? t('msg_rate_limited') : t('msg_invalid_domain')) + ' (' + (e.message || e.status) + ')');
      toast(e.status === 429 ? t('msg_rate_limited') : t('msg_check_failed'), 'error');
      return null;
    }
    if (!DEMO_MODE) {
      setLoading('result', false);
      showError('checkError', t('msg_check_failed') + (e && e.message ? ' (' + e.message + ')' : ''));
      toast(t('msg_check_failed'), 'error');
      return null;
    }
    result = demoResult(domain);
    setDemoNote('result', true);
    toast(t('msg_demo_result'), 'info');
  } finally {
    clearTimeout(waking);
  }
  if (!quiet) setLoading('result', false);
  renderResult(result);
  return result;
}

function renderResult(result, silent = false) {
  if (!has('resultCard')) return;
  state.lastResult = result;
  const score = Math.max(0, Math.min(100, Number(result.flip_score) || 0));
  setText('resDomain', result.domain);
  const badge = $('resStatus');
  badge.textContent = localStatus(result.status);
  badge.className = 'status-badge ' + statusSlug(result.status);
  setText('resNote', result.note);
  setText('resRegistrar', result.registrar);
  setText('resCreated', formatDate(result.created));
  setText('resExpires', formatDate(result.expires));
  setText('resDaysLeft', result.days_left ? result.days_left + ' ' + (state.lang === 'ar' ? 'يوم' : 'days') : '—');
  setText('resHttpCode', result.http_code);
  setText('resTitle', result.title);
  setText('resRedirect', result.redirect_to);
  setText('resEmails', result.emails);
  setText('resTlds', Array.isArray(result.tlds_taken) ? result.tlds_taken.join(', ') : result.tlds_taken);
  setText('resEstValue', result.estimated_value);
  setText('resConfidence', localConfidence(result.confidence));
  setText('resCheckedAt', formatDateTime(result.checked_at));
  setText('resPitchSubject', result.pitch && result.pitch.subject);
  setText('resPitchBody', result.pitch && result.pitch.body);
  if (has('resTier')) $('resTier').textContent = localTier(result.flip_tier, score);

  const arc = $('resGaugeArc');
  if (arc) {
    arc.style.strokeDashoffset = String(state.gaugeCircle);
    const target = state.gaugeCircle * (1 - score / 100);
    requestAnimationFrame(() => requestAnimationFrame(() => { arc.style.strokeDashoffset = String(target); }));
  }
  const valueEl = $('resScoreValue');
  if (valueEl) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || silent) {
      valueEl.textContent = String(score);
    } else {
      let current = 0;
      valueEl.textContent = '0';
      const step = Math.max(1, Math.round(score / 35));
      const timer = setInterval(() => {
        current = Math.min(score, current + step);
        valueEl.textContent = String(current);
        if (current >= score) clearInterval(timer);
      }, 26);
    }
  }

  /* Outbound links: never leave a dead # link active. */
  const mapping = { affiliateRegister: 'register_url', affiliateMarket: 'market_url', affiliateTrademark: 'trademark_url' };
  Object.keys(mapping).forEach((id) => {
    const a = $(id);
    if (!a) return;
    const url = result[mapping[id]];
    if (url && /^https?:\/\//i.test(url)) {
      a.href = url;
      a.hidden = false;
      a.removeAttribute('aria-disabled');
    } else {
      a.removeAttribute('href');
      a.setAttribute('aria-disabled', 'true');
      a.hidden = true;
    }
  });
  $('resultCard').hidden = false;
}

/* ---------- Bulk scanner ---------- */
function renderInputReport(report, extra) {
  const el = $('bulkInputReport');
  if (!el) return;
  const parts = [t('bulk_report_valid', { count: report.domains.length })];
  if (report.duplicates || (extra && extra.duplicates)) parts.push(t('bulk_report_duplicates', { count: report.duplicates + ((extra && extra.duplicates) || 0) }));
  if (report.invalid || (extra && extra.invalid)) parts.push(t('bulk_report_invalid', { count: report.invalid + ((extra && extra.invalid) || 0) }));
  if (report.truncated) parts.push(t('bulk_report_truncated', { count: report.truncated }));
  parts.push(t('bulk_report_total', { count: report.total }));
  el.textContent = parts.join(' · ');
  el.classList.toggle('warn', Boolean(report.invalid || report.truncated || report.duplicates));
  el.hidden = false;
}

function summarize(results) {
  const count = (s) => results.filter((r) => String(r.status).toLowerCase().replace(/\s+/g, '_') === s).length;
  return {
    total: results.length,
    available: count('available'), for_sale: count('for_sale'), parked: count('parked'),
    developed: count('developed'), expired: count('expired'),
    avg_score: results.length ? Math.round(results.reduce((a, r) => a + (Number(r.flip_score) || 0), 0) / results.length) : 0
  };
}
function renderSummary(summary, fallbackTotal) {
  const s = summary || {};
  setText('bulkTotal', s.total != null ? s.total : fallbackTotal);
  setText('bulkAvailable', s.available); setText('bulkForSale', s.for_sale);
  setText('bulkParked', s.parked); setText('bulkDeveloped', s.developed);
  setText('bulkExpired', s.expired); setText('bulkAvgScore', s.avg_score);
  const box = $('bulkSummary');
  if (box) box.hidden = false;
}
function visibleBulkResults() {
  const q = state.bulkFilterText.trim().toLowerCase();
  const filter = state.bulkFilterStatus;
  return state.bulkResults.filter((r) => {
    if (q && !String(r.domain || '').toLowerCase().includes(q)) return false;
    if (filter !== 'all' && statusSlug(r.status) !== filter) return false;
    return true;
  });
}
function renderBulkTable(results) {
  const body = $('bulkTableBody');
  if (!body) return;
  if (!results.length) {
    if ($('bulkTableWrap')) $('bulkTableWrap').hidden = true;
    if ($('tableToolbar')) $('tableToolbar').hidden = true;
    if ($('bulkEmpty')) $('bulkEmpty').hidden = false;
    return;
  }
  const visible = visibleBulkResults();
  const rows = visible.slice().sort((a, b) => state.bulkSortAsc
    ? (Number(a.flip_score) || 0) - (Number(b.flip_score) || 0)
    : (Number(b.flip_score) || 0) - (Number(a.flip_score) || 0));
  body.innerHTML = rows.length ? rows.map((r) => {
    const score = Number(r.flip_score) || 0;
    const color = score >= 80 ? 'var(--green)' : score >= 60 ? 'var(--teal)' : score >= 40 ? 'var(--gold)' : 'var(--red)';
    return '<tr>' +
      '<td class="domain-cell">' + esc(r.domain) + '</td>' +
      '<td><span class="table-status ' + statusSlug(r.status) + '">' + esc(localStatus(r.status)) + '</span></td>' +
      '<td class="score-cell" style="color:' + color + '">' + score + '</td>' +
      '<td>' + esc(localTier(r.flip_tier, score)) + '</td>' +
      '<td>' + esc(r.registrar || '—') + '</td>' +
      '<td>' + esc(formatDate(r.expires)) + '</td>' +
      '<td><button class="row-btn" type="button" data-row-domain="' + esc(r.domain) + '">' + esc(t('row_check')) + '</button></td></tr>';
  }).join('') : '<tr><td colspan="7" class="table-empty">' + esc(t('bulk_rows_empty')) + '</td></tr>';
  if ($('bulkTableWrap')) $('bulkTableWrap').hidden = false;
  if ($('tableToolbar')) $('tableToolbar').hidden = false;
  const label = $('bulkCountLabel');
  if (label) {
    label.textContent = visible.length === results.length
      ? results.length + ' ' + t('bulk_count')
      : t('bulk_showing', { shown: visible.length, total: results.length });
  }
  if ($('bulkExportBtn')) $('bulkExportBtn').disabled = state.demo.bulk || !results.length;
  const sortBtn = $('bulkSortScore');
  if (sortBtn) {
    sortBtn.classList.toggle('is-active', state.bulkSortAsc);
    sortBtn.title = state.bulkSortAsc ? t('sort_asc') : t('sort_desc');
    sortBtn.setAttribute('aria-label', sortBtn.title);
  }
}
function exportCSV() {
  if (state.demo.bulk) { toast(t('demo_note'), 'error'); return; }
  if (!state.bulkResults.length) { toast(t('msg_export_empty'), 'error'); return; }
  const cols = ['domain', 'status', 'flip_score', 'flip_tier', 'registrar', 'created', 'expires', 'days_left', 'estimated_value', 'confidence', 'checked_at', 'emails', 'market_url'];
  const csv = core.buildCsv(state.bulkResults, cols);
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'domainscout-results-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(t('msg_csv_done'), 'success');
}

/* ---------- Generator ---------- */
function demoSuggestions(keywords, tlds, style, count) {
  const parts = [];
  keywords.forEach((k) => {
    parts.push(k);
    parts.push(k + (style === 'brandable' ? 'ly' : style === 'premium' ? 'hub' : ''));
    if (style === 'keyword') parts.push(k + 'zone');
    if (style === 'short') parts.push(k.slice(0, 5));
  });
  const extras = ['nova', 'vertex', 'pulse', 'orbit', 'lumen', 'craft', 'swift', 'core', 'spark', 'aura'];
  extras.forEach((e) => parts.push(parts.length % 2 ? e + keywords[0] : keywords[0] + e));
  const uniq = [...new Set(parts.filter(Boolean))];
  return Array.from({ length: Math.min(count, 20) }, (_, i) => {
    const name = uniq[i % uniq.length];
    const tld = tlds[i % tlds.length];
    const h = hashString(name + tld);
    const score = 45 + (h % 54);
    return { domain: name + '.' + tld, score, tier: localTier(null, score), available: null };
  });
}
async function runGenerator(keywords, tlds, style) {
  setLoading('gen', true);
  setDemoNote('gen', false);
  let payload;
  try {
    payload = await api('/suggest', { method: 'POST', body: { keywords, tlds, count: 20, style }, timeout: 30000 });
    state.apiOnline = true; updateApiStatus();
  } catch (e) {
    state.apiOnline = false; updateApiStatus();
    if (e && e.status === 429) {
      setLoading('gen', false);
      toast(t('msg_rate_limited'), 'error');
      return;
    }
    if (!DEMO_MODE) { setLoading('gen', false); toast(t('msg_gen_failed'), 'error'); return; }
    payload = { suggestions: demoSuggestions(keywords, tlds, style, 20) };
    setDemoNote('gen', true);
    toast(t('msg_gen_failed'), 'info');
  }
  setLoading('gen', false);
  state.suggestions = Array.isArray(payload.suggestions) ? payload.suggestions : [];
  renderSuggestions(state.suggestions);
  toast(t('msg_gen_done', { count: state.suggestions.length }), 'success');
}
function renderSuggestions(items) {
  const grid = $('genResults');
  if (!grid) return;
  if (!items.length) {
    grid.innerHTML = '';
    if ($('genEmpty')) $('genEmpty').hidden = false;
    if ($('genResultHead')) $('genResultHead').hidden = true;
    return;
  }
  if ($('genEmpty')) $('genEmpty').hidden = true;
  if ($('genResultHead')) $('genResultHead').hidden = false;
  if ($('genCount')) $('genCount').textContent = String(items.length);
  grid.innerHTML = items.map((s) => {
    const score = Number(s.score) || 0;
    const url = 'check.html?domain=' + encodeURIComponent(s.domain);
    return '<article class="suggestion-card">' +
      '<span class="suggestion-domain">' + esc(s.domain) + '</span>' +
      '<span class="suggestion-meta"><span class="suggestion-tier">' + esc(s.tier || localTier(null, score)) + '</span>' +
      '<span class="suggestion-score">' + score + '/100</span></span>' +
      '<span class="suggestion-note">' + esc(t('gen_unverified')) + '</span>' +
      '<span class="suggestion-actions">' +
      '<button class="mini-btn" type="button" data-copy-suggest="' + esc(s.domain) + '"><svg class="icon"><use href="#i-copy"/></svg>' + esc(t('gen_copy')) + '</button>' +
      '<a class="mini-btn" href="' + esc(url) + '"><svg class="icon"><use href="#i-search"/></svg>' + esc(t('gen_analyze')) + '</a>' +
      '</span></article>';
  }).join('');
}

/* ---------- Copy to clipboard ---------- */
async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
    else {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    toast(t('msg_copied'), 'success');
  } catch (_) { toast(t('msg_copy_failed'), 'error'); }
}

/* ---------- Shared UI ---------- */
function initNav() {
  const toggle = $('mobileMenuBtn'), menu = $('navMenu');
  if (!toggle || !menu) return;
  const iconOpen = $('menuIconOpen'), iconClose = $('menuIconClose');
  const setOpen = (open) => {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (iconOpen) iconOpen.hidden = open;
    if (iconClose) iconClose.hidden = !open;
  };
  toggle.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setOpen(false); toggle.focus(); } });
  document.addEventListener('click', (e) => {
    if (!menu.classList.contains('open')) return;
    if (!menu.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
  });
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
}
function initReveal() {
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('visible'); obs.unobserve(entry.target); } });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach((el) => obs.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('visible'));
  }
}
function initFaq() {
  document.querySelectorAll('.faq-q').forEach((btn) => btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    const isOpen = item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach((other) => {
      other.classList.remove('open');
      const q = other.querySelector('.faq-q');
      if (q) q.setAttribute('aria-expanded', 'false');
    });
    if (!isOpen) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
  }));
}

/* ---------- Page: checker ---------- */
function initChecker() {
  if (!has('checkForm')) return;
  $('checkForm').addEventListener('submit', (e) => {
    e.preventDefault();
    runCheck($('domainInput').value, { do_tlds: $('checkTlds') ? $('checkTlds').checked : true });
  });
  if (has('copyDomainBtn')) $('copyDomainBtn').addEventListener('click', () => copyText(state.lastResult ? state.lastResult.domain : ($('resDomain') ? $('resDomain').textContent : '')));
  if (has('copyPitchBtn')) $('copyPitchBtn').addEventListener('click', () => {
    const r = state.lastResult;
    copyText(r && r.pitch ? (r.pitch.subject + '\n\n' + r.pitch.body) : ($('resPitchBody') ? $('resPitchBody').textContent : ''));
  });
  ['affiliateRegister', 'affiliateMarket', 'affiliateTrademark'].forEach((id) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('click', (e) => {
      if (el.getAttribute('aria-disabled') === 'true') { e.preventDefault(); toast(t('msg_no_affiliate'), 'info'); }
    });
  });
  const requested = new URLSearchParams(window.location.search).get('domain');
  if (requested) {
    const domain = normalizeDomain(requested);
    if (isValidDomain(domain)) {
      $('domainInput').value = domain;
      runCheck(domain, { do_tlds: true });
    } else {
      toast(t('msg_invalid_domain'), 'error');
    }
  }
}

/* ---------- Page: bulk ---------- */
function initBulk() {
  if (!has('bulkForm')) return;
  $('bulkForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const report = core.parseBulkInput($('bulkInput').value, BULK_LIMIT);
    renderInputReport(report);
    if (!report.domains.length) {
      const box = $('bulkInputReport');
      if (box) box.classList.add('warn');
      toast(t('msg_bulk_empty'), 'error');
      return;
    }
    if (report.truncated) toast(t('msg_bulk_truncated', { count: report.domains.length, limit: BULK_LIMIT }), 'info');
    runBulk(report.domains, $('bulkTlds') ? $('bulkTlds').checked : true, report);
  });
  if (has('bulkSortScore')) $('bulkSortScore').addEventListener('click', () => {
    state.bulkSortAsc = !state.bulkSortAsc;
    renderBulkTable(state.bulkResults);
  });
  if (has('bulkExportBtn')) $('bulkExportBtn').addEventListener('click', exportCSV);
  if (has('bulkFilterText')) $('bulkFilterText').addEventListener('input', () => {
    state.bulkFilterText = $('bulkFilterText').value;
    if (state.bulkResults.length) renderBulkTable(state.bulkResults);
  });
  if (has('bulkFilterStatus')) $('bulkFilterStatus').addEventListener('change', () => {
    state.bulkFilterStatus = $('bulkFilterStatus').value;
    if (state.bulkResults.length) renderBulkTable(state.bulkResults);
  });
  if (has('bulkTableBody')) $('bulkTableBody').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-row-domain]');
    if (btn) window.location.href = 'check.html?domain=' + encodeURIComponent(btn.dataset.rowDomain);
  });
  if (has('bulkInput')) $('bulkInput').addEventListener('input', () => {
    const box = $('bulkInputReport');
    if (box) box.hidden = true;
  });
}

async function runBulk(domains, doTlds, report) {
  setLoading('bulk', true);
  setDemoNote('bulk', false);
  if ($('bulkSummary')) $('bulkSummary').hidden = true;
  if ($('bulkEmpty')) $('bulkEmpty').hidden = true;
  if ($('tableToolbar')) $('tableToolbar').hidden = true;
  let payload;
  try {
    payload = await api('/bulk', { method: 'POST', body: { domains, options: { timeout: 8, do_tlds: doTlds } }, timeout: 180000 });
    state.apiOnline = true; updateApiStatus();
  } catch (e) {
    state.apiOnline = false; updateApiStatus();
    if (e && e.status === 429) {
      setLoading('bulk', false);
      toast(t('msg_rate_limited'), 'error');
      return;
    }
    if (!DEMO_MODE) {
      setLoading('bulk', false);
      toast(t('msg_check_failed'), 'error');
      return;
    }
    payload = { results: domains.map(demoResult) };
    setDemoNote('bulk', true);
    toast(t('msg_bulk_failed'), 'info');
  }
  setLoading('bulk', false);
  const results = Array.isArray(payload.results) ? payload.results : [];
  state.bulkResults = results;
  state.bulkSortAsc = false;
  state.bulkFilterText = '';
  state.bulkFilterStatus = 'all';
  if (has('bulkFilterText')) $('bulkFilterText').value = '';
  if (has('bulkFilterStatus')) $('bulkFilterStatus').value = 'all';
  const summary = payload.summary || summarize(results);
  renderSummary(summary, results.length);
  if (report) renderInputReport(report, {
    duplicates: Number(payload.duplicates_removed) || 0,
    invalid: Array.isArray(payload.invalid_domains) ? payload.invalid_domains.length : 0
  });
  renderBulkTable(results);
  toast(t('msg_bulk_done', { count: results.length }), 'success');
}

/* ---------- Page: generator ---------- */
function initGenerator() {
  if (!has('genForm')) return;
  $('genForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const keywords = $('genKeywords').value.split(/[\s,،]+/).map((s) => s.trim()).filter(Boolean).slice(0, 5);
    if (!keywords.length) { toast(t('msg_gen_empty'), 'error'); return; }
    const tlds = Array.from(document.querySelectorAll('#genTldChips input:checked')).map((i) => i.value);
    if (!tlds.length) { toast(t('msg_gen_no_tld'), 'error'); return; }
    runGenerator(keywords, tlds, $('genStyle').value);
  });
  if (has('genResults')) $('genResults').addEventListener('click', (e) => {
    const copyBtn = e.target.closest('[data-copy-suggest]');
    if (copyBtn) { e.preventDefault(); copyText(copyBtn.dataset.copySuggest); }
  });
}

/* ---------- Boot ---------- */
document.addEventListener('DOMContentLoaded', () => {
  if (!core || typeof core.isValidDomain !== 'function') {
    console.error('DomainScout Pro: js/core.js failed to load; tools are disabled.');
    return;
  }
  initTheme();
  initLanguage();
  applyLanguage(state.lang);
  initNav();
  initReveal();
  initFaq();
  initChecker();
  initBulk();
  initGenerator();
  if (has('year')) $('year').textContent = String(new Date().getFullYear());
  if (has('backToTop')) $('backToTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  if (has('bulkEmpty')) $('bulkEmpty').hidden = false;
  if (has('genEmpty')) $('genEmpty').hidden = false;
  checkHealth();
});
