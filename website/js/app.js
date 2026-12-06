/* ================================================================
   DomainScout Pro — front-end application (vanilla JS, no build)
   ================================================================ */

/* >>> CONFIGURATION — change API_BASE to your production URL <<< */
/* Production backend (Render free tier). Override before loading app.js with:
   <script>window.DS_API_BASE = 'https://your-api.onrender.com/api/v1';</script>
   Local development: window.DS_API_BASE = 'http://localhost:8000/api/v1'. */
const API_BASE = window.DS_API_BASE || 'https://domainscout-api.onrender.com/api/v1';
/* DEMO_MODE = true  -> if the API is unreachable, realistic demo data is shown.
   DEMO_MODE = false -> API errors are shown instead of demo data. */
const DEMO_MODE = true;
const REQUEST_TIMEOUT = 9000;
/* ================================================================ */

const I18N = {
  ar: {
    site_title: 'DomainScout Pro — ماسح النطاقات الذكي وتحليل فرص الربح',
    site_description: 'فحص نطاقات لحظي، تقييم فرصة ربح، ماسح دفعات ومولّد أسماء ذكي لتجارة النطاقات.',
    api_checking: 'جارٍ التحقق من الخادم…',
    api_online: 'الخادم متصل · بيانات مباشرة',
    api_demo: 'وضع العرض · بيانات تجريبية',
    nav_features: 'المميزات', nav_checker: 'فحص نطاق', nav_bulk: 'الماسح الجماعي',
    nav_generator: 'مولّد الأسماء', nav_trends: 'الاتجاهات', nav_pricing: 'الأسعار',
    nav_extension: 'إضافة كروم',
    ext_eyebrow: 'إضافة المتصفح', ext_title: 'افحص أي نطاق وأنت تتصفّح',
    ext_sub: 'ثبّت إضافة DomainScout Pro في كروم، واضغط الأيقونة على أي موقع لترى درجة الاستثمار والحالة والقيمة والمسجّل — دون مغادرة الصفحة.',
    ext_b1: 'نتيجة كاملة بضغطة واحدة على أي موقع',
    ext_b2: 'قائمة مراقبة محلية للنطاقات التي تدرسها',
    ext_b3: 'واجهة عربية وإنجليزية بدعم كامل لليمين لليسار',
    ext_b4: 'بلا حسابات، بلا متتبّعات، بلا إعلانات',
    ext_cta: 'تحميل الإضافة', ext_more: 'تفاصيل الإضافة',
    ext_note: 'مجانية · Manifest V3 · تعمل على Chrome وEdge وBrave وKiwi (Firefox يحتاج حزمة منفصلة)',
    nav_faq: 'الأسئلة الشائعة', nav_cta: 'جرّب مجاناً',
    hero_title_1: 'اكتشف النطاق', hero_title_2: 'الربّاح قبل السوق',
    hero_sub: 'فحص لحظي، تقييم فرصة ربح ذكي، وماسح دفعات احترافي. كل ما تحتاجه لتجارة النطاقات في منصة واحدة — ابدأ مجاناً دون تسجيل.',
    hero_cta_primary: 'افحص نطاقك الآن', hero_cta_secondary: 'استكشف المميزات',
    hero_search_label: 'أدخل النطاق', hero_search_placeholder: 'اكتب اسم النطاق… مثال: myname.com',
    hero_search_btn: 'فحص سريع', hero_example_label: 'جرّب:', hero_result_details: 'عرض التفاصيل',
    fact_1a: 'WHOIS + DNS', fact_1b: 'بيانات مباشرة',
    fact_2a: 'بدون حساب', fact_2b: 'ابدأ فوراً',
    fact_3a: 'عربي / إنجليزي', fact_3b: 'واجهة كاملة',
    fact_4a: 'Manifest V3', fact_4b: 'إضافة خفيفة',
    visual_fast: 'فحص سريع', visual_trend: 'اتجاه السوق',
    visual_flip_score: 'درجة الربح',
    trust_title: 'مدعوم بأدوات السوق الموثوقة',
    features_eyebrow: 'منصة متكاملة', features_title: 'كل أدوات تجارة النطاقات في مكان واحد',
    features_sub: 'من أول فكرة حتى بيع النطاق: بيانات دقيقة، تقييم ذكي، وتدفق عمل لا يتوقف.',
    f1_title: 'فحص WHOIS لحظي', f1_desc: 'بيانات المسجّل، تاريخ الإنشاء والانتهاء، خوادم DNS ورمز الاستجابة في طلب واحد.',
    f2_title: 'تقييم Flip Score', f2_desc: 'خوارزمية تجمع الامتداد، العمر، القيمة التقديرية والطلب لتعطيك درجة من 100.',
    f3_title: 'ماسح دفعات', f3_desc: 'أدخل حتى 200 نطاق دفعة واحدة، رتّب النتائج بالدرجة وصدّرها إلى CSV فوراً.',
    f4_title: 'مولّد أسماء ذكي', f4_desc: 'حوّل كلماتك المفتاحية إلى عشرات الأسماء التجارية القابلة للتسجيل مع درجة لكل اسم.',
    f5_title: 'تحليل الاتجاهات', f5_desc: 'تابع الامتدادات والكلمات الأكثر طلباً واكتشف فرص السوق قبل أن يكتشفها الآخرون.',
    f6_title: 'فحص العلامات والروابط', f6_desc: 'روابط مباشرة لفحص العلامة التجارية، التسجيل لدى المسجّل، ورسائل بيع جاهزة للإرسال.',
    af_eyebrow: 'القائمة الكاملة', af_title: 'كل ميزة في المنصة — بلا استثناء',
    af_sub: 'من أول فحص حتى إتمام البيع: هذه كل قدرات DomainScout Pro، موزّعة على أربع مجموعات.',
    af_g1: 'التحليل والبيانات', af_g2: 'أدوات العمل', af_g3: 'إدارة الفرص', af_g4: 'المنصات والتخصيص',
    af1_t: 'فحص WHOIS وDNS وHTTP', af1_d: 'المسجّل، تواريخ الإنشاء والانتهاء، خوادم الأسماء، رمز الاستجابة — في طلب واحد.',
    af2_t: 'Flip Score من 100', af2_d: 'درجة استثمارية تجمع الامتداد والطول والعمر والطلب، مع تصنيف Premium Gem أو Strong Flip.',
    af3_t: 'تقدير القيمة ومستوى الثقة', af3_d: 'نطاق سعري متوقع لكل نطاق مع درجة ثقة (عالية/متوسطة/منخفضة) مبنية على بيانات السوق.',
    af4_t: 'حالة النطاق والامتدادات البديلة', af4_d: 'متاح، مُطوّر، باركد، للبيع، منتهي — مع فحص الامتدادات الأخرى المتاحة لنفس الاسم.',
    af5_t: 'ماسح دفعات + تصدير CSV', af5_d: 'افحص حتى 200 نطاق مرة واحدة، رتّب النتائج، وصدّرها إلى جدول بضغطة.',
    af6_t: 'مولّد أسماء ذكي', af6_d: 'أربعة أنماط (Brandable / Short / Keyword / Premium) مع درجة لكل اسم مقترح.',
    af7_t: 'استخراج النطاقات والإيميلات', af7_d: 'الصق أي نص — قائمة أو مقال أو رسالة — واستخرج كل النطاقات والإيميلات فيه.',
    af8_t: 'رسالة بيع جاهزة', af8_d: 'Cold Pitch احترافي لعرض نطاقك على مالك موقع مشابه، جاهز للنسخ والتعديل.',
    af9_t: 'قائمة مراقبة', af9_d: 'احفظ النطاقات التي تدرسها وتابعها لاحقاً من التطبيق أو الإضافة.',
    af10_t: 'سجل البحث', af10_d: 'كل نطاق فحصته محفوظ مع تاريخه، لتعود إليه دون إعادة الفحص.',
    af11_t: 'إحصاءات وتحليلات', af11_d: 'عدد الفحوصات، النطاقات المتاحة التي وجدتها، متوسط الدرجات، وأكثر الامتدادات.',
    af12_t: 'روابط أفلييت مدمجة', af12_d: 'تسجيل لدى Namecheap، بيع عبر Sedo، وفحص العلامات في USPTO من نفس النتيجة.',
    af13_t: 'تطبيق أندرويد', af13_d: 'نفس المحرك في جيبك: فحص، دفعات، مولّد، مراقبة، ووضع Pro.',
    af14_t: 'إضافة كروم', af14_d: 'تحليل النطاق الحالي بضغطة، قائمة مراقبة، وواجهة عربية — Manifest V3.',
    af15_t: 'عربي/إنجليزي + وضع ليلي', af15_d: 'واجهة كاملة بلغتين مع RTL صحيح، ووضع ليلي يتبع نظامك أو تختاره يدوياً.',
    af16_t: 'API عام وخادم قابل للتعديل', af16_d: 'واجهة REST موثّقة (Swagger) وإمكانية ربط خادمك الخاص من الإعدادات.',

    checker_eyebrow: 'أداة مباشرة', checker_title: 'افحص أي نطاق الآن',
    checker_sub: 'أدخل اسم النطاق واحصل على تقرير كامل: الحالة، درجة الربح، بيانات التسجيل، وروابط الشراء.',
    checker_input_label: 'اسم النطاق', checker_placeholder: 'مثال: example.com',
    checker_btn: 'ابدأ الفحص', checker_tlds: 'فحص الامتدادات الأخرى أيضاً',
    checker_hint: 'النتائج تُحدَّث مباشرة من الخادم، أو من بيانات تجريبية عند انقطاع الاتصال.',
    res_label_domain: 'النطاق', res_label_score: 'درجة الفرصة', res_label_registrar: 'المسجّل',
    res_label_created: 'تاريخ الإنشاء', res_label_expires: 'تاريخ الانتهاء',
    res_label_days: 'الأيام المتبقية', res_label_http: 'رمز الاستجابة', res_label_title: 'عنوان الصفحة',
    res_label_redirect: 'إعادة توجيه إلى', res_label_emails: 'رسائل التواصل',
    res_label_tlds: 'امتدادات محجوزة', res_label_value: 'القيمة التقديرية',
    res_label_checked: 'آخر فحص', res_pitch_title: 'رسالة بيع جاهزة', res_copy_pitch: 'نسخ',
    aff_register: 'سجّل النطاق', aff_market: 'اعرضه في السوق', aff_trademark: 'فحص العلامة التجارية',
    bulk_eyebrow: 'إنتاجية أعلى', bulk_title: 'امسح قائمة نطاقات دفعة واحدة',
    bulk_sub: 'الصق قائمتك (حتى 200 نطاق)، اضغط فحص، ثم رتّب النتائج وصدّرها إلى CSV بضغطة زر.',
    bulk_label: 'قائمة النطاقات', bulk_placeholder: 'aihub.com\nsmarttech.io\nnovadomain.net',
    bulk_tlds: 'فحص الامتدادات البديلة', bulk_btn: 'تشغيل الماسح',
    bulk_hint: 'يفصل بين النطاقات بسطر جديد أو فاصلة أو مسافة. يمكنك لصق نصوص تحتوي على روابط ورسائل بريد أيضاً.',
    bulk_summary_title: 'ملخص النتائج', bulk_total: 'الإجمالي', bulk_available: 'متاح',
    bulk_for_sale: 'للبيع', bulk_parked: 'موقوف', bulk_developed: 'مطوّر',
    bulk_expired: 'منتهي', bulk_avg: 'متوسط الدرجة', bulk_export: 'تصدير CSV',
    bulk_empty: 'أدخل نطاقات أعلاه لعرض النتائج هنا.',
    th_domain: 'النطاق', th_status: 'الحالة', th_score: 'الدرجة', th_tier: 'التصنيف',
    th_registrar: 'المسجّل', th_expires: 'الانتهاء', th_action: 'إجراء',
    row_check: 'فحص', bulk_count: 'نطاق تم فحصه', sort_asc: 'مرتّب تنازلياً — اضغط للتصاعدي', sort_desc: 'مرتّب تصاعدياً — اضغط للتنازلي',
    gen_eyebrow: 'الإلهام يبدأ هنا', gen_title: 'مولّد أسماء النطاقات الذكي',
    gen_sub: 'أدخل كلماتك المفتاحية واختر الامتدادات والأسلوب، واحصل على أفكار جاهزة للفحص والشراء.',
    gen_keywords_label: 'الكلمات المفتاحية', gen_keywords_placeholder: 'tech, ai, smart',
    gen_tlds_label: 'الامتدادات', gen_style_label: 'الأسلوب',
    style_brandable: 'اسم تجاري مبتكر', style_short: 'قصير ومباشر',
    style_keyword: 'مركّز على الكلمة', style_premium: 'فخم واحترافي',
    gen_btn: 'ولّد الأسماء', gen_hint: 'اضغط على أي اسم لفحصه فوراً في أداة الفحص.',
    gen_empty: 'ستظهر الأسماء المقترحة هنا بعد التوليد.',
    gen_count_suffix: 'اسم مقترح', gen_suggestion_tier: 'تصنيف',
    trends_eyebrow: 'قرارات مبنية على البيانات', trends_title: 'اتجاهات السوق لحظياً',
    trends_sub: 'اعرف ما يبحث عنه المشترون الآن: الامتدادات الرائجة، الكلمات الصاعدة، ومؤشرات السوق.',
    trends_tlds: 'الامتدادات الأكثر رواجاً', trends_keywords: 'الكلمات الأكثر طلباً',
    trends_updated: 'آخر تحديث', stats_checks: 'فحص', stats_available: 'نطاق متاح', stats_avg: 'متوسط الدرجة',
    pricing_eyebrow: 'أسعار بسيطة', pricing_title: 'ابدأ مجاناً، وارتقِ عند الحاجة',
    pricing_sub: 'بدون رسوم مخفية. ألغِ في أي وقت. كل خطة تشمل التحديثات المجانية.',
    plan_free: 'المجانية', plan_pro: 'احترافي', plan_agency: 'وكالات',
    price_free: 'للبدء واستكشاف المنصة', price_pro: 'للمستثمرين الجادين في تجارة النطاقات',
    price_agency: 'للفرق والوكالات التي تدير محافظ كبيرة', period: '/ شهر', popular: 'الأكثر اختياراً',
    cta_free: 'ابدأ مجاناً', cta_pro: 'ترقية إلى احترافي', cta_agency: 'تواصل معنا',
    pf1: '100 فحص يومياً', pf2: 'تقييم Flip Score أساسي', pf3: 'مولّد الأسماء',
    pf4: 'تصدير CSV للماسح الجماعي',
    pp1: '1,000 فحص يومياً', pp2: 'تقييم متقدم وقيمة تقديرية',
    pp3: 'ماسح دفعات حتى 200 نطاق', pp4: 'قائمة مراقبة حتى 200 نطاق', pp5: 'رسائل بيع مخصّصة',
    pricing_note: 'الخطط المدفوعة غير متاحة للشراء بعد — كل الميزات الحالية متاحة مجاناً أثناء التجهيز.',
    pa1: 'كل ميزات خطة احترافي', pa2: '5 مقاعد للفريق', pa3: 'ماسح دفعات حتى 200 نطاق',
    pa4: 'وصول API مع مفتاح خاص', pa5: 'دعم أولوية وتقارير مخصّصة',
    steps_eyebrow: 'بسيط وسريع', steps_title: 'أربع خطوات من الفكرة إلى الصفقة',
    steps_sub: 'لا تحتاج خبرة تقنية. المنصة تتولى العمل عنك.',
    step1_title: 'اكتب اسم النطاق', step1_desc: 'أدخل نطاقاً واحداً أو الصق قائمة كاملة بالنطاقات التي تهتم بها.',
    step2_title: 'افحص وحلّل', step2_desc: 'نجمع بيانات WHOIS والسوق ونحسب درجة الفرصة لكل نطاق.',
    step3_title: 'قارن واختر', step3_desc: 'رتّب النتائج، اقترن الامتدادات، واختر أفضل الفرص استثماراً.',
    step4_title: 'سجّل أو أعد البيع', step4_desc: 'اشترِ عبر رابط المسجّل، أو اعرض النطاق في السوق برسالة جاهزة.',
    testi_eyebrow: 'آراء المستخدمين', testi_title: 'يثق بها متداولو النطاقات',
    testi_sub: 'قصص حقيقية من مستثمرين يبحثون عن الفرصة التالية.',
    t1_quote: '"وفرت عليّ ساعات من البحث اليدوي. درجة الفرصة تساعدني على اتخاذ القرار في ثوانٍ بدل أيام."',
    t1_name: 'محمد العتيبي', t1_role: 'مستثمر نطاقات',
    t2_quote: '"الماسح الجماعي وتصدير CSV غيّرا طريقة عملي. أفحص مئات الأسماء في دقيقة واحدة."',
    t2_name: 'سارة الخالدي', t2_role: 'مديرة وكالة تسويق',
    t3_quote: '"مولّد الأسماء يعطيني أفكاراً لم أكن سأصل إليها. وروابط السوق والعلامة التجارية في مكان واحد."',
    t3_name: 'عمر الشمري', t3_role: 'مطور مواقع',
    faq_eyebrow: 'أسئلة شائعة', faq_title: 'كل ما تريد معرفته',
    faq_sub: 'لم تجد إجابتك؟ تواصل معنا وسنرد في أقرب وقت.', faq_contact: 'راسلنا',
    q1: 'هل أحتاج حساباً لتجربة المنصة؟',
    a1: 'لا. يمكنك فحص النطاقات واستخدام المولّد مجاناً دون تسجيل. الحساب يمنحك حصصاً يومية أكبر وميزات متقدمة.',
    q2: 'كيف يتم حساب Flip Score؟',
    a2: 'نجمع بيانات WHOIS والتاريخ والامتداد والطلب في السوق ونحوّلها إلى درجة من 0 إلى 100 تساعدك على ترتيب الفرص.',
    q3: 'هل يمكنني فحص عدة نطاقات دفعة واحدة؟',
    a3: 'نعم. الصق قائمة بالدومينات في أداة الفحص الجماعي، ثم رتّب النتائج وصدّرها كملف CSV.',
    q4: 'ماذا يحدث إذا كان الخادم غير متصل؟',
    a4: 'يعرض الموقع بيانات تجريبية مع تنبيه ثابت أعلى النتيجة يوضّح أنها ليست فحصاً حقيقياً، حتى لا تختلط بالبيانات الفعلية.',
    q5: 'هل البيانات دقيقة ومحدّثة؟',
    a5: 'نقرأ بيانات WHOIS مباشرة عند الفحص. بعض المسجّلين يخفون بياناتهم، ولذلك نعرض الحالة Unknown عند تعذر التحقق.',
    q6: 'كيف أربط روابط الأفلييت الخاصة بي؟',
    a6: 'أضف علامتك في إعدادات الباكند، وستظهر روابط التسجيل والسوق تلقائياً في نتائج الفحص مع وسم الأفلييت الخاص بك.',
    final_kicker: 'ابدأ اليوم', final_title: 'فرصتك القادمة تبعد نقرة واحدة',
    final_sub: 'اكتشف النطاق الذي سيربح غداً. جرّب DomainScout Pro مجاناً — لا بطاقة ائتمان مطلوبة.',
    final_cta: 'افحص نطاقك الأول', final_note: 'مجاني للأبد · بدون تسجيل · نتائج فورية',
    footer_about: 'منصة ذكية لبحث النطاقات وتقييم فرص الربح. بيانات دقيقة، أدوات سريعة، وقرارات أفضل.',
    footer_product: 'المنتج', footer_resources: 'المصادر', footer_company: 'الشركة',
    footer_docs: 'التوثيق', footer_api: 'حالة API', footer_about_us: 'من نحن',
    footer_contact: 'تواصل معنا', footer_privacy: 'سياسة الخصوصية', footer_terms: 'الشروط والأحكام',
    footer_rights: 'جميع الحقوق محفوظة.',
    footer_disclaimer: 'الأدوات لأغراض البحث فقط. الأسعار والتقييمات تقديرية وليست نصيحة مالية. روابط الأفلييت قد تمنحنا عمولة دون تكلفة إضافية عليك.',
    status_available: 'متاح', status_for_sale: 'للبيع', status_parked: 'موقوف',
    status_developed: 'مطوّر', status_expired: 'منتهي', status_unknown: 'غير معروف', status_invalid: 'غير صالح',
    tier_gem: 'جوهرة مميزة', tier_strong: 'فرصة قوية', tier_good: 'فرصة جيدة',
    tier_fair: 'متوسط', tier_weak: 'ضعيف',
    demo_pitch_subject: 'عرض لشراء نطاق {domain}',
    demo_pitch_body: 'مرحباً، لاحظت أن نطاق {domain} قد يكون مناسباً لمشروعك. هو اسم قصير وواضح بامتداد مميز، ويمكن نقله إليك بسهولة. أخبرني إن كنت مهتماً.',
    msg_copied: 'تم النسخ إلى الحافظة', msg_copy_failed: 'تعذر النسخ، حاول مرة أخرى',
    msg_enter_domain: 'أدخل اسم نطاق للمتابعة', msg_invalid_domain: 'صيغة النطاق غير صحيحة — جرّب مثالاً مثل example.com',
    msg_checking: 'جارٍ فحص النطاق…', msg_check_failed: 'تعذر الفحص. تحقق من اتصال الخادم وحاول مجدداً.',
    msg_demo_result: 'تعذر الاتصال بالخادم — البيانات المعروضة تجريبية.',
    msg_bulk_empty: 'أدخل نطاقاً واحداً على الأقل', msg_bulk_done: 'تم فحص {count} نطاقاً',
    msg_bulk_failed: 'تعذر إكمال الفحص الجماعي — تم استخدام بيانات تجريبية.',
    msg_export_empty: 'لا توجد نتائج لتصديرها بعد', msg_csv_done: 'تم تنزيل ملف CSV',
    msg_gen_empty: 'أدخل كلمة مفتاحية واحدة على الأقل', msg_gen_no_tld: 'اختر امتداداً واحداً على الأقل',
    msg_gen_done: 'تم توليد {count} اسم مقترح', msg_gen_failed: 'تعذر التوليد — تم استخدام بيانات تجريبية.',
    msg_trends_failed: 'تعذر تحميل الاتجاهات — عرضنا بيانات تجريبية.',
    msg_checkout: 'الدفع غير متاح بعد — هذه الخطة قيد التجهيز.',
    msg_waking: 'الخادم يستيقظ الآن (قد يستغرق حتى دقيقة)…',
    demo_note: 'بيانات تجريبية — الخادم غير متاح حالياً. هذه النتائج ليست فحصاً حقيقياً.',
    msg_no_affiliate: 'رابط غير متوفر بعد', msg_lang_switched: 'تم تغيير اللغة إلى العربية'
  },
  en: {
    site_title: 'DomainScout Pro — Smart Domain Scanner & Flip Score',
    site_description: 'Live domain checks, flip scoring, bulk scanner and a smart name generator for domain investors.',
    api_checking: 'Checking server…',
    api_online: 'Server online · live data',
    api_demo: 'Demo mode · sample data',
    nav_features: 'Features', nav_checker: 'Domain check', nav_bulk: 'Bulk scanner',
    nav_generator: 'Generator', nav_trends: 'Trends', nav_pricing: 'Pricing',
    nav_extension: 'Chrome extension',
    ext_eyebrow: 'Browser extension', ext_title: 'Check any domain while you browse',
    ext_sub: 'Install the DomainScout Pro extension for Chrome, then click the toolbar icon on any site to see the flip score, status, value and registrar without leaving the page.',
    ext_b1: 'A full read on any website in one click',
    ext_b2: 'A local watchlist for the domains you are considering',
    ext_b3: 'Arabic and English interface with full right-to-left support',
    ext_b4: 'No accounts, no trackers, no ads',
    ext_cta: 'Download extension', ext_more: 'Extension details',
    ext_note: 'Free · Manifest V3 · Works on Chrome, Edge, Brave and Kiwi (Firefox needs a separate build)',
    nav_faq: 'FAQ', nav_cta: 'Try it free',
    hero_title_1: 'Find the domain', hero_title_2: 'before the market does',
    hero_sub: 'Live scans, intelligent flip scoring and a professional bulk scanner. Everything you need for domain flipping in one place — start free, no signup.',
    hero_cta_primary: 'Check a domain now', hero_cta_secondary: 'Explore features',
    hero_search_label: 'Enter a domain', hero_search_placeholder: 'Type a domain… e.g. myname.com',
    hero_search_btn: 'Quick check', hero_example_label: 'Try:', hero_result_details: 'View details',
    fact_1a: 'WHOIS + DNS', fact_1b: 'live data',
    fact_2a: 'No account', fact_2b: 'start right away',
    fact_3a: 'Arabic / English', fact_3b: 'full interface',
    fact_4a: 'Manifest V3', fact_4b: 'lightweight add-on',
    visual_fast: 'Fast scans', visual_trend: 'Market trend',
    visual_flip_score: 'FLIP SCORE',
    trust_title: 'Powered by trusted market tools',
    features_eyebrow: 'All-in-one platform', features_title: 'Every domain-flipping tool in one place',
    features_sub: 'From first idea to final sale: accurate data, smart scoring and a workflow that never stops.',
    f1_title: 'Live WHOIS lookup', f1_desc: 'Registrar data, creation and expiry dates, DNS servers and response code in one request.',
    f2_title: 'Flip Score', f2_desc: 'An algorithm combining extension, age, estimated value and demand into a score out of 100.',
    f3_title: 'Bulk scanner', f3_desc: 'Scan up to 200 domains at once, sort by score and export to CSV instantly.',
    f4_title: 'Smart name generator', f4_desc: 'Turn keywords into dozens of brandable names with a score for each one.',
    f5_title: 'Market analytics', f5_desc: 'Track in-demand extensions and rising keywords to spot opportunities early.',
    f6_title: 'Trademark & links', f6_desc: 'Direct links for trademark search, registrar checkout and ready-to-send sales pitches.',
    af_eyebrow: 'The full list', af_title: 'Every feature in the platform — no exceptions',
    af_sub: 'From the first check to closing the sale: every DomainScout Pro capability, grouped into four areas.',
    af_g1: 'Analysis & data', af_g2: 'Workflow tools', af_g3: 'Deal management', af_g4: 'Platforms & customization',
    af1_t: 'WHOIS, DNS and HTTP lookup', af1_d: 'Registrar, creation and expiry dates, nameservers and response code — in one request.',
    af2_t: 'Flip Score out of 100', af2_d: 'An investment score combining TLD, length, age and demand, ranked Premium Gem or Strong Flip.',
    af3_t: 'Value estimate and confidence', af3_d: 'A predicted price range for every domain with high, medium or low confidence based on market data.',
    af4_t: 'Status and alternative TLDs', af4_d: 'Available, developed, parked, for sale or expired — plus a check of the other TLDs for the same name.',
    af5_t: 'Bulk scanner + CSV export', af5_d: 'Check up to 200 domains at once, sort the results and export them to a spreadsheet in one click.',
    af6_t: 'Smart name generator', af6_d: 'Four styles (Brandable, Short, Keyword, Premium) with a score for every suggested name.',
    af7_t: 'Domain and email extraction', af7_d: 'Paste any text — a list, an article, a message — and pull out every domain and email address.',
    af8_t: 'Ready-to-send sales pitch', af8_d: 'A professional cold pitch to offer your domain to a similar site owner, ready to copy and edit.',
    af9_t: 'Watchlist', af9_d: 'Save the domains you are researching and revisit them later from the app or the extension.',
    af10_t: 'Search history', af10_d: 'Every domain you checked is stored with its date, so you can return without re-running the check.',
    af11_t: 'Stats and analytics', af11_d: 'Checks performed, available domains found, average scores and the most common TLDs.',
    af12_t: 'Built-in affiliate links', af12_d: 'Register at Namecheap, sell via Sedo and run a USPTO trademark search from the same result.',
    af13_t: 'Android app', af13_d: 'The same engine in your pocket: checks, bulk, generator, watchlist and Pro mode.',
    af14_t: 'Chrome extension', af14_d: 'Analyze the current domain in one click, keep a watchlist and use an Arabic UI — Manifest V3.',
    af15_t: 'Arabic/English + dark mode', af15_d: 'A fully bilingual interface with proper RTL and a dark theme that follows your system or your choice.',
    af16_t: 'Public API and custom server', af16_d: 'A documented REST API (Swagger) and the option to point the app at your own server from Settings.',

    checker_eyebrow: 'Live tool', checker_title: 'Check any domain right now',
    checker_sub: 'Enter a name and get a full report: status, flip score, registration data and buying links.',
    checker_input_label: 'Domain name', checker_placeholder: 'e.g. example.com',
    checker_btn: 'Start check', checker_tlds: 'Also check other extensions',
    checker_hint: 'Results come live from the API; if the server is offline, clearly labelled sample data is shown.',
    res_label_domain: 'Domain', res_label_score: 'Flip score', res_label_registrar: 'Registrar',
    res_label_created: 'Created', res_label_expires: 'Expires', res_label_days: 'Days left',
    res_label_http: 'HTTP code', res_label_title: 'Page title', res_label_redirect: 'Redirects to',
    res_label_emails: 'Contact emails', res_label_tlds: 'Taken extensions', res_label_value: 'Estimated value',
    res_label_checked: 'Last checked', res_pitch_title: 'Ready-to-send pitch', res_copy_pitch: 'Copy',
    aff_register: 'Register domain', aff_market: 'List on marketplace', aff_trademark: 'Trademark search',
    bulk_eyebrow: 'More productive', bulk_title: 'Scan a whole list at once',
    bulk_sub: 'Paste your list (up to 200 domains), hit scan, then sort the results and export them to CSV in one click.',
    bulk_label: 'Domain list', bulk_placeholder: 'aihub.com\nsmarttech.io\nnovadomain.net',
    bulk_tlds: 'Check alternative extensions', bulk_btn: 'Run scanner',
    bulk_hint: 'Separate domains with a new line, comma or space. You can also paste text containing URLs and emails.',
    bulk_summary_title: 'Result summary', bulk_total: 'Total', bulk_available: 'Available',
    bulk_for_sale: 'For sale', bulk_parked: 'Parked', bulk_developed: 'Developed',
    bulk_expired: 'Expired', bulk_avg: 'Avg. score', bulk_export: 'Export CSV',
    bulk_empty: 'Enter some domains above to see results here.',
    th_domain: 'Domain', th_status: 'Status', th_score: 'Score', th_tier: 'Tier',
    th_registrar: 'Registrar', th_expires: 'Expires', th_action: 'Action',
    row_check: 'Check', bulk_count: 'domains scanned', sort_asc: 'Sorted descending — click for ascending', sort_desc: 'Sorted ascending — click for descending',
    gen_eyebrow: 'Ideas start here', gen_title: 'Smart domain name generator',
    gen_sub: 'Enter keywords, pick extensions and a style, then get ideas ready to check and register.',
    gen_keywords_label: 'Keywords', gen_keywords_placeholder: 'tech, ai, smart',
    gen_tlds_label: 'Extensions', gen_style_label: 'Style',
    style_brandable: 'Brandable', style_short: 'Short & direct', style_keyword: 'Keyword-focused', style_premium: 'Premium',
    gen_btn: 'Generate names', gen_hint: 'Click any name to check it instantly in the checker.',
    gen_empty: 'Suggested names will appear here after generating.',
    gen_count_suffix: 'suggestions', gen_suggestion_tier: 'Tier',
    trends_eyebrow: 'Data-driven decisions', trends_title: 'Market trends, live',
    trends_sub: 'See what buyers search for right now: trending extensions, rising keywords and market signals.',
    trends_tlds: 'Trending extensions', trends_keywords: 'Most searched keywords',
    trends_updated: 'Last updated', stats_checks: 'checks', stats_available: 'available found', stats_avg: 'avg. score',
    pricing_eyebrow: 'Simple pricing', pricing_title: 'Start free, upgrade when you need to',
    pricing_sub: 'No hidden fees. Cancel anytime. All plans include free updates.',
    plan_free: 'Free', plan_pro: 'Pro', plan_agency: 'Agency',
    price_free: 'To explore the platform', price_pro: 'For serious domain investors',
    price_agency: 'For teams managing large portfolios', period: '/ month', popular: 'Most popular',
    cta_free: 'Start for free', cta_pro: 'Upgrade to Pro', cta_agency: 'Contact us',
    pf1: '100 checks per day', pf2: 'Basic flip score', pf3: 'Name generator', pf4: 'Bulk CSV export',
    pp1: '1,000 checks per day', pp2: 'Advanced scoring & valuation', pp3: 'Bulk scans up to 200 domains',
    pp4: 'Watchlist up to 200 domains', pp5: 'Custom sales pitches',
    pricing_note: 'Paid plans are not purchasable yet — every current feature is free while we finish billing.',
    pa1: 'Everything in Pro', pa2: '5 team seats', pa3: 'Bulk scans up to 200 domains',
    pa4: 'API access with private key', pa5: 'Priority support & custom reports',
    steps_eyebrow: 'Simple and fast', steps_title: 'Four steps from idea to deal',
    steps_sub: 'No technical skills needed. The platform does the work.',
    step1_title: 'Enter a domain name', step1_desc: 'Type one domain or paste a full list of names you care about.',
    step2_title: 'Scan & analyse', step2_desc: 'We collect WHOIS and market data and calculate an opportunity score.',
    step3_title: 'Compare & choose', step3_desc: 'Sort results, compare extensions and pick the best investments.',
    step4_title: 'Register or resell', step4_desc: 'Buy via the registrar link or list it with a ready-made sales pitch.',
    testi_eyebrow: 'User stories', testi_title: 'Trusted by domain traders',
    testi_sub: 'Real stories from investors hunting for the next opportunity.',
    t1_quote: '"It saved me hours of manual research. The opportunity score lets me decide in seconds instead of days."',
    t1_name: 'Mohammed Al-Otaibi', t1_role: 'Domain investor',
    t2_quote: '"The bulk scanner and CSV export changed my workflow. I check hundreds of names in a single minute."',
    t2_name: 'Sarah Al-Khalidi', t2_role: 'Marketing agency owner',
    t3_quote: '"The generator gives me names I would never have found. Market and trademark links are in one place."',
    t3_name: 'Omar Al-Shamri', t3_role: 'Web developer',
    faq_eyebrow: 'FAQ', faq_title: 'Everything you want to know',
    faq_sub: 'Didn\'t find your answer? Get in touch and we will reply shortly.', faq_contact: 'Contact us',
    q1: 'Do I need an account to try it?',
    a1: 'No. You can check domains and use the generator for free without signing up. An account gives you a larger daily quota and advanced features.',
    q2: 'How is the Flip Score calculated?',
    a2: 'We combine WHOIS data, age, extension and market demand into a score from 0 to 100 that helps you rank opportunities.',
    q3: 'Can I scan multiple domains at once?',
    a3: 'Yes. Paste a list into the bulk scanner, sort the results and export them as a CSV file.',
    q4: 'What if the server is offline?',
    a4: 'The site shows sample data with a persistent notice above the result, so it is never mistaken for a real check.',
    q5: 'Is the data accurate and up to date?',
    a5: 'We read WHOIS data live at scan time. Some registrars hide their details, so we show Unknown when verification is not possible.',
    q6: 'How do I connect my affiliate links?',
    a6: 'Add your tag in the backend settings, and registrar and marketplace links automatically include your affiliate ID.',
    final_kicker: 'Start today', final_title: 'Your next opportunity is one click away',
    final_sub: 'Discover the domain that will win tomorrow. Try DomainScout Pro for free — no credit card required.',
    final_cta: 'Check your first domain', final_note: 'Free forever · No signup · Instant results',
    footer_about: 'A smart platform for domain research and flip scoring. Accurate data, fast tools and better decisions.',
    footer_product: 'Product', footer_resources: 'Resources', footer_company: 'Company',
    footer_docs: 'Documentation', footer_api: 'API status', footer_about_us: 'About us',
    footer_contact: 'Contact', footer_privacy: 'Privacy policy', footer_terms: 'Terms of service',
    footer_rights: 'All rights reserved.',
    footer_disclaimer: 'Tools are for research only. Prices and valuations are estimates and not financial advice. Affiliate links may earn us a commission at no extra cost to you.',
    status_available: 'Available', status_for_sale: 'For sale', status_parked: 'Parked',
    status_developed: 'Developed', status_expired: 'Expired', status_unknown: 'Unknown', status_invalid: 'Invalid',
    tier_gem: 'Premium Gem', tier_strong: 'Strong Flip', tier_good: 'Good Deal',
    tier_fair: 'Fair', tier_weak: 'Low Potential',
    demo_pitch_subject: 'Offer for {domain}',
    demo_pitch_body: 'Hi, I noticed {domain} could be a great fit for your project. It is a short, memorable name with a strong extension, and I can transfer it to you quickly. Let me know if you are interested.',
    msg_copied: 'Copied to clipboard', msg_copy_failed: 'Could not copy — please try again',
    msg_enter_domain: 'Enter a domain name to continue', msg_invalid_domain: 'Invalid domain format — try example.com',
    msg_checking: 'Checking domain…', msg_check_failed: 'Check failed. Verify the server connection and try again.',
    msg_demo_result: 'Server unreachable — the data shown is sample data.',
    msg_bulk_empty: 'Enter at least one domain', msg_bulk_done: 'Scanned {count} domains',
    msg_bulk_failed: 'Bulk scan could not complete — using demo data instead.',
    msg_export_empty: 'No results to export yet', msg_csv_done: 'CSV file downloaded',
    msg_gen_empty: 'Enter at least one keyword', msg_gen_no_tld: 'Select at least one extension',
    msg_gen_done: 'Generated {count} suggestions', msg_gen_failed: 'Generation failed — using demo data.',
    msg_trends_failed: 'Could not load trends — showing demo data.',
    msg_checkout: 'Checkout is not available yet — this plan is still being prepared.',
    msg_waking: 'Waking the server… this can take up to a minute.',
    demo_note: 'Sample data — the server is offline. These results are not a real check.',
    msg_no_affiliate: 'Link not available yet', msg_lang_switched: 'Language switched to English'
  }
};

/* ---------- State ---------- */
const state = {
  lang: localStorage.getItem('ds-lang') === 'en' ? 'en' : 'ar',
  apiOnline: false,
  lastResult: null,
  bulkResults: [],
  bulkSortAsc: false,
  suggestions: [],
  trends: null,
  stats: null,
  demo: { result: false, bulk: false, gen: false, trends: false },
  gaugeCircle: 2 * Math.PI * 82
};

const $ = (id) => document.getElementById(id);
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
  const icon = document.createElement('svg');
  icon.className = 'icon';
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
  localStorage.setItem('ds-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#070e1d' : '#f4f7fd');
}
function initTheme() {
  const saved = localStorage.getItem('ds-theme');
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
  document.body.setAttribute('dir', rtl ? 'rtl' : 'ltr');
  document.body.setAttribute('lang', state.lang);
  localStorage.setItem('ds-lang', state.lang);
  document.title = t('site_title');
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', t('site_description'));
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    const active = btn.dataset.lang === state.lang;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  if (state.lastResult) renderResult(state.lastResult, true);
  if (state.bulkResults.length) renderBulkTable(state.bulkResults);
  if (state.suggestions.length) renderSuggestions(state.suggestions);
  if (state.trends) renderTrends(state.trends, state.stats);
  ['result', 'bulk', 'gen', 'trends'].forEach((kind) => {
    if (state.demo[kind]) setDemoNote(kind, true);
  });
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
    let data;
    try { data = await res.json(); } catch (_) { data = null; }
    if (!res.ok) throw new Error((data && data.detail) || ('HTTP ' + res.status));
    return data;
  } finally { clearTimeout(timer); }
}

function updateApiStatus() {
  const el = $('apiStatus');
  if (!el) return;
  el.textContent = t(state.apiOnline ? 'api_online' : 'api_demo');
  el.parentElement.classList.toggle('is-demo', !state.apiOnline);
}
async function checkHealth() {
  try {
    const data = await api('/health', { timeout: 20000 });
    state.apiOnline = !!(data && (data.status === 'ok' || data.version));
  } catch (_) { state.apiOnline = false; }
  updateApiStatus();
}

/* ---------- Utilities ---------- */
function normalizeDomain(raw) {
  let d = String(raw || '').trim().toLowerCase();
  d = d.replace(/^https?:\/\//, '').replace(/^www\./, '');
  d = d.split(/[\/?#:,\s]/)[0];
  return d.replace(/[^a-z0-9.\-]/g, '');
}
function isValidDomain(d) {
  return /^(?!-)[a-z0-9-]{1,63}(\.[a-z0-9-]{1,63})+$/i.test(d) && d.includes('.');
}
function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}
function esc(str) {
  return String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function statusSlug(status) {
  const key = String(status || '').toLowerCase().replace(/\s+/g, '_');
  return ['available', 'for_sale', 'parked', 'developed', 'expired', 'unknown', 'invalid'].includes(key) ? key.replace('_', '-') : 'unknown';
}
function localStatus(status) {
  const key = String(status || '').toLowerCase().replace(/\s+/g, '_');
  return t('status_' + key, null) !== 'status_' + key ? t('status_' + key) : (status || '—');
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
function formatDate(value) {
  if (!value || value === '—') return '—';
  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(state.lang === 'ar' ? 'ar' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
function setText(id, value) { const el = $(id); if (el) el.textContent = value && String(value).trim() ? String(value) : '—'; }

/* Persistently mark fabricated fallback data, so it is never mistaken for a
   real WHOIS/DNS result. Toasts disappear; this notice stays on screen. */
function setDemoNote(kind, on) {
  state.demo[kind] = !!on;
  const ids = { result: 'resDemoNote', bulk: 'bulkDemoNote', gen: 'genDemoNote', trends: 'trendsDemoNote' };
  const el = $(ids[kind]);
  if (!el) return;
  el.hidden = !on;
  el.textContent = on ? t('demo_note') : '';
}

/* ---------- Demo data ---------- */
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

/* ---------- Single check ---------- */
function setLoading(which, on) {
  const map = {
    result: ['resultCard', 'resultSkeleton'],
    bulk: ['bulkTableWrap', 'bulkSkeleton'],
    gen: ['genResults', 'genSkeleton']
  };
  const [contentId, skeletonId] = map[which];
  const content = $(contentId), skeleton = $(skeletonId);
  if (on) {
    if (content) content.hidden = true;
    if (skeleton) skeleton.hidden = false;
    if (which === 'bulk') $('bulkEmpty').hidden = true;
    if (which === 'gen') { $('genEmpty').hidden = true; $('genResultHead').hidden = true; }
  } else { if (skeleton) skeleton.hidden = true; }
}
async function runCheck(rawDomain, options = {}) {
  const domain = normalizeDomain(rawDomain);
  if (!domain) { toast(t('msg_enter_domain'), 'error'); return null; }
  if (!isValidDomain(domain)) { toast(t('msg_invalid_domain'), 'error'); return null; }
  $('domainInput').value = domain;
  $('heroDomain').value = domain;
  const quiet = !!options.quiet;
  if (!quiet) setLoading('result', true);
  const err = $('checkError'); if (err) err.hidden = true;
  let result;
  /* Render can take 30-60s to wake from idle: warn instead of failing at 9s. */
  const waking = setTimeout(() => { if (!quiet) toast(t('msg_waking'), 'info'); }, 6000);
  try {
    result = await api('/check', { method: 'POST', body: { domain, options: { timeout: 8, do_tlds: !!options.do_tlds } }, timeout: 75000 });
    state.apiOnline = true; updateApiStatus();
    setDemoNote('result', false);
  } catch (e) {
    state.apiOnline = false; updateApiStatus();
    if (!DEMO_MODE) {
      if (!quiet) { setLoading('result', false); if (err) { err.textContent = t('msg_check_failed') + ' (' + e.message + ')'; err.hidden = false; } }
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
  state.lastResult = result;
  const card = $('resultCard');
  if (!card) return;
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
  setText('resConfidence', result.confidence ? (state.lang === 'ar' ? 'الثقة: ' : 'Confidence: ') + result.confidence : '');
  $('resCheckedAt').textContent = (state.lang === 'ar' ? 'آخر فحص: ' : 'Checked: ') + formatDate(result.checked_at);
  setText('resPitchSubject', result.pitch && result.pitch.subject);
  setText('resPitchBody', result.pitch && result.pitch.body);
  $('resTier').textContent = localTier(result.flip_tier, score);

  /* Animated gauge */
  const arc = $('resGaugeArc');
  arc.style.strokeDashoffset = String(state.gaugeCircle);
  const target = state.gaugeCircle * (1 - score / 100);
  requestAnimationFrame(() => requestAnimationFrame(() => { arc.style.strokeDashoffset = String(target); }));
  const valueEl = $('resScoreValue');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || silent) {
    valueEl.textContent = String(score);
  } else {
    let current = 0;
    const step = Math.max(1, Math.round(score / 35));
    const timer = setInterval(() => {
      current = Math.min(score, current + step);
      valueEl.textContent = String(current);
      if (current >= score) clearInterval(timer);
    }, 26);
  }

  /* Affiliate links */
  const mapping = { affiliateRegister: 'register_url', affiliateMarket: 'market_url', affiliateTrademark: 'trademark_url' };
  Object.keys(mapping).forEach((id) => {
    const a = $(id);
    const url = result[mapping[id]];
    if (a) {
      if (url && /^https?:\/\//i.test(url)) { a.href = url; a.removeAttribute('aria-disabled'); a.style.opacity = '1'; }
      else { a.href = '#'; a.setAttribute('aria-disabled', 'true'); a.style.opacity = '.5'; }
    }
  });
  card.hidden = false;
  if (!silent) {
    $('heroResult').hidden = false;
    setText('heroResDomain', result.domain);
    $('heroResStatus').textContent = localStatus(result.status);
    $('heroResScore').textContent = String(score);
    $('heroResTier').textContent = localTier(result.flip_tier, score);
  }
}

/* ---------- Bulk scanner ---------- */
function parseDomains(text) {
  const found = String(text || '').toLowerCase().match(/[a-z0-9-]+(?:\.[a-z0-9-]+)+/g) || [];
  const seen = new Set();
  return found.map(normalizeDomain).filter((d) => { if (seen.has(d) || !isValidDomain(d)) return false; seen.add(d); return true; }).slice(0, 200);
}
async function runBulk(domains, doTlds) {
  setLoading('bulk', true);
  setDemoNote('bulk', false);
  $('bulkSummary').hidden = true; $('bulkEmpty').hidden = true; $('tableToolbar').hidden = true;
  let payload;
  try {
    payload = await api('/bulk', { method: 'POST', body: { domains, options: { timeout: 8, do_tlds: doTlds } }, timeout: 180000 });
    state.apiOnline = true; updateApiStatus();
  } catch (e) {
    state.apiOnline = false; updateApiStatus();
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
  const summary = payload.summary || summarize(results);
  renderSummary(summary, results.length);
  renderBulkTable(results);
  toast(t('msg_bulk_done', { count: results.length }), 'success');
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
  $('bulkSummary').hidden = false;
}
function renderBulkTable(results) {
  const body = $('bulkTableBody');
  if (!body) return;
  if (!results.length) { $('bulkTableWrap').hidden = true; $('tableToolbar').hidden = true; $('bulkEmpty').hidden = false; return; }
  const sorted = results.slice().sort((a, b) => state.bulkSortAsc ? (a.flip_score || 0) - (b.flip_score || 0) : (b.flip_score || 0) - (a.flip_score || 0));
  body.innerHTML = sorted.map((r, i) => {
    const score = Number(r.flip_score) || 0;
    const color = score >= 80 ? 'var(--green)' : score >= 60 ? 'var(--teal)' : score >= 40 ? 'var(--gold)' : 'var(--red)';
    return '<tr><td>' + (i + 1) + '</td>' +
      '<td class="domain-cell">' + esc(r.domain) + '</td>' +
      '<td><span class="table-status ' + statusSlug(r.status) + '">' + esc(localStatus(r.status)) + '</span></td>' +
      '<td class="score-cell" style="color:' + color + '">' + score + '</td>' +
      '<td>' + esc(localTier(r.flip_tier, score)) + '</td>' +
      '<td>' + esc(r.registrar || '—') + '</td>' +
      '<td>' + esc(formatDate(r.expires)) + '</td>' +
      '<td><button class="row-btn" type="button" data-row-domain="' + esc(r.domain) + '">' + esc(t('row_check')) + '</button></td></tr>';
  }).join('');
  $('bulkTableWrap').hidden = false;
  $('tableToolbar').hidden = false;
  $('bulkCountLabel').textContent = results.length + ' ' + t('bulk_count');
  $('bulkExportBtn').disabled = state.demo.bulk;
  const sortBtn = $('bulkSortScore');
  sortBtn.classList.toggle('is-active', state.bulkSortAsc);
  sortBtn.title = state.bulkSortAsc ? t('sort_asc') : t('sort_desc');
}
function exportCSV() {
  if (state.demo.bulk) { toast(t('demo_note'), 'error'); return; }
  if (!state.bulkResults.length) { toast(t('msg_export_empty'), 'error'); return; }
  const cols = ['domain', 'status', 'flip_score', 'flip_tier', 'registrar', 'created', 'expires', 'days_left', 'estimated_value', 'emails', 'market_url'];
  const header = cols.join(',');
  const rows = state.bulkResults.map((r) => cols.map((c) => '"' + String(r[c] == null ? '' : r[c]).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + header + '\r\n' + rows], { type: 'text/csv;charset=utf-8;' });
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
  if (!items.length) { grid.innerHTML = ''; $('genEmpty').hidden = false; $('genResultHead').hidden = true; return; }
  $('genEmpty').hidden = true; $('genResultHead').hidden = false;
  $('genCount').textContent = String(items.length);
  grid.innerHTML = items.map((s) => {
    const score = Number(s.score) || 0;
    return '<button class="suggestion-card" type="button" data-suggest="' + esc(s.domain) + '">' +
      '<span class="suggestion-domain">' + esc(s.domain) + '</span>' +
      '<span class="suggestion-meta"><span class="suggestion-tier">' + esc(s.tier || localTier(null, score)) + '</span>' +
      '<span class="suggestion-score">' + score + '/100</span></span></button>';
  }).join('');
}

/* ---------- Trends ---------- */
function demoTrends() {
  return {
    trends: {
      trending_tlds: [
        { tld: 'ai', score: 92 }, { tld: 'io', score: 84 }, { tld: 'dev', score: 76 },
        { tld: 'com', score: 71 }, { tld: 'app', score: 63 }, { tld: 'co', score: 58 }
      ],
      trending_keywords: ['ai', 'crypto', 'cloud', 'studio', 'vertex', 'smart', 'labs', 'nova', 'pay', 'edge'],
      updated_at: new Date().toISOString()
    },
    stats: { total_checks: 128400, available_found: 12480, avg_flip_score: 68, top_tlds: ['com', 'ai', 'io'] }
  };
}
async function loadTrends() {
  try {
    const [tr, st] = await Promise.all([api('/trends', { timeout: 20000 }), api('/stats', { timeout: 20000 })]);
    state.trends = tr; state.stats = st;
    state.apiOnline = true;
    setDemoNote('trends', false);
  } catch (e) {
    const demo = demoTrends();
    state.trends = demo.trends; state.stats = demo.stats;
    state.apiOnline = false;
    setDemoNote('trends', true);
    if (state.suggestions.length === 0) toast(t('msg_trends_failed'), 'info');
  }
  updateApiStatus();
  renderTrends(state.trends, state.stats);
}
function renderTrends(trends, stats) {
  const grid = $('trendsGrid');
  if (grid && trends) {
    const items = (trends.trending_tlds || []).slice(0, 6);
    grid.innerHTML = items.length ? items.map((x) => {
      const score = Number(x.score) || 0;
      return '<div class="trend-row"><span class="tld">.' + esc(x.tld) + '</span>' +
        '<span class="trend-track"><span class="trend-bar" style="width:' + score + '%"></span></span>' +
        '<span class="val">' + score + '</span></div>';
    }).join('') : '<p class="updated">' + esc(t('gen_empty')) + '</p>';
    $('trendsUpdated').textContent = t('trends_updated') + ': ' + formatDate(trends.updated_at);
  }
  const kw = $('trendsKeywords');
  if (kw && trends) {
    kw.innerHTML = (trends.trending_keywords || []).slice(0, 12).map((k) => {
      const word = typeof k === 'string' ? k : (k.keyword || k.word || k.tld || '');
      return '<span class="keyword-chip">' + esc(word) + '</span>';
    }).join('');
  }
  const sg = $('statsGrid');
  if (sg && stats) {
    const fmt = (n) => Number(n || 0).toLocaleString(state.lang === 'ar' ? 'en-US' : 'en-US');
    sg.innerHTML =
      '<div><strong>' + fmt(stats.total_checks) + '</strong><span>' + esc(t('stats_checks')) + '</span></div>' +
      '<div><strong>' + fmt(stats.available_found) + '</strong><span>' + esc(t('stats_available')) + '</span></div>' +
      '<div><strong>' + fmt(stats.avg_flip_score) + '</strong><span>' + esc(t('stats_avg')) + '</span></div>';
  }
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

/* ---------- UI wiring ---------- */
function initEvents() {
  /* mobile menu */
  const toggle = $('mobileMenuBtn'), menu = $('navMenu');
  const closeMenu = () => {
    menu.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    $('menuIconOpen').hidden = false; $('menuIconClose').hidden = true;
  };
  toggle.addEventListener('click', () => {
    const open = !menu.classList.contains('open');
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    $('menuIconOpen').hidden = open; $('menuIconClose').hidden = !open;
  });

  /* smooth scrolling + close menu */
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href').slice(1);
    const target = id ? document.getElementById(id) : null;
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      closeMenu();
    }
  }));
  $('backToTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* example chips */
  document.querySelectorAll('.example-chip').forEach((chip) => chip.addEventListener('click', () => {
    $('heroDomain').value = chip.dataset.domain;
    runCheck(chip.dataset.domain, { do_tlds: true });
  }));

  /* hero form */
  $('heroForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = $('heroDomain').value;
    if (!d.trim()) { toast(t('msg_enter_domain'), 'error'); return; }
    runCheck(d, { do_tlds: true });
  });

  /* checker form */
  $('checkForm').addEventListener('submit', (e) => {
    e.preventDefault();
    runCheck($('domainInput').value, { do_tlds: $('checkTlds').checked });
  });

  /* copy buttons */
  $('copyDomainBtn').addEventListener('click', () => copyText(state.lastResult ? state.lastResult.domain : $('resDomain').textContent));
  $('copyPitchBtn').addEventListener('click', () => {
    const r = state.lastResult;
    copyText(r && r.pitch ? (r.pitch.subject + '\n\n' + r.pitch.body) : $('resPitchBody').textContent);
  });

  /* affiliate links with no URL */
  ['affiliateRegister', 'affiliateMarket', 'affiliateTrademark'].forEach((id) => $(id).addEventListener('click', (e) => {
    if ($(id).getAttribute('aria-disabled') === 'true') { e.preventDefault(); toast(t('msg_no_affiliate'), 'info'); }
  }));

  /* bulk form */
  $('bulkForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const domains = parseDomains($('bulkInput').value);
    if (!domains.length) { toast(t('msg_bulk_empty'), 'error'); return; }
    runBulk(domains, $('bulkTlds').checked);
  });
  $('bulkSortScore').addEventListener('click', () => {
    state.bulkSortAsc = !state.bulkSortAsc;
    renderBulkTable(state.bulkResults);
  });
  $('bulkExportBtn').addEventListener('click', exportCSV);
  $('bulkTableBody').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-row-domain]');
    if (btn) {
      runCheck(btn.dataset.rowDomain, { do_tlds: true });
      $('checker').scrollIntoView({ behavior: 'smooth' });
    }
  });

  /* generator */
  $('genForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const keywords = $('genKeywords').value.split(/[\s,،]+/).map((s) => s.trim()).filter(Boolean).slice(0, 5);
    if (!keywords.length) { toast(t('msg_gen_empty'), 'error'); return; }
    const tlds = Array.from(document.querySelectorAll('#genTldChips input:checked')).map((i) => i.value);
    if (!tlds.length) { toast(t('msg_gen_no_tld'), 'error'); return; }
    runGenerator(keywords, tlds, $('genStyle').value);
  });
  $('genResults').addEventListener('click', (e) => {
    const card = e.target.closest('[data-suggest]');
    if (card) {
      runCheck(card.dataset.suggest, { do_tlds: true });
      $('checker').scrollIntoView({ behavior: 'smooth' });
    }
  });

  /* FAQ accordion */
  document.querySelectorAll('.faq-q').forEach((btn) => btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    const isOpen = item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach((other) => {
      other.classList.remove('open');
      other.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
    });
    if (!isOpen) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
  }));

  /* Checkout / upgrade buttons — hook your own URLs here */
  document.querySelectorAll('[data-checkout]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    /* const CHECKOUT_URLS = { pro: 'https://...', agency: 'https://...' };
       if (CHECKOUT_URLS[a.dataset.checkout]) window.open(CHECKOUT_URLS[a.dataset.checkout], '_blank', 'noopener'); */
    api('/subscribe', { method: 'POST', body: { plan: a.dataset.checkout } }).then((data) => {
      if (data && data.checkout_url && /^https?:\/\//.test(data.checkout_url)) window.open(data.checkout_url, '_blank', 'noopener');
      else toast(t('msg_checkout'), 'info');
    }).catch(() => toast(t('msg_checkout'), 'info'));
  }));

  /* reveal on scroll */
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('visible'); obs.unobserve(entry.target); } });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach((el) => obs.observe(el));

    const statObs = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) { animateStats(); statObs.disconnect(); }
    }, { threshold: 0.4 });
    statObs.observe($('heroStats'));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('visible'));
    animateStats();
  }
}

function animateStats() {
  document.querySelectorAll('[data-count]').forEach((el) => {
    const raw = Number(el.dataset.count) || 0;
    const suffix = el.dataset.suffix || '';
    const decimals = Number(el.dataset.decimals) || 0;
    const target = decimals ? raw / Math.pow(10, decimals) : raw;
    const duration = 1500;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const value = target * eased;
      el.textContent = (decimals ? value.toFixed(decimals) : Math.round(value).toLocaleString('en-US')) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/* ---------- Boot ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initLanguage();
  applyLanguage(state.lang);
  initEvents();
  $('bulkEmpty').hidden = false;
  $('genEmpty').hidden = false;
  $('year').textContent = String(new Date().getFullYear());
  checkHealth();
  loadTrends();
});
