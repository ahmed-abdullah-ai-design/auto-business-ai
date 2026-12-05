// Cloudflare Pages Function: service landing pages, server-rendered at /services/<slug>
const SITE = 'https://edara-ai.pages.dev';

const SERVICES = {
  'business-builder': {
    name: 'باني الأعمال',
    nameEn: 'Business Builder',
    desc: 'باني الأعمال في إدارة يبني خطة مشروع من 21 قسم من فكرتك وأرقامك، بأحد عشر وضعًا حسب مرحلتك. النتائج تقديرية وتراجعها قبل التنفيذ.',
    h1: 'باني الأعمال: خطة مشروع كاملة من فكرتك وأرقامك',
    intro: 'باني الأعمال بيسألك أسئلة قصيرة عن فكرتك وجمهورك وقناتك ورأس مالك وتكاليفك، وبعدها يطلع لك خطة مشروع مرتبة في أقسام تقدر تحفظها وترجع لها وتصدّرها. مفيش أرقام من عندنا: كل حساب مبني على اللي إنت كتبته.',
    what: [
      ['أحد عشر وضع حسب مرحلتك', 'خطة سريعة لو لسه بتفكر، خطة احترافية لو محتاج تفصيل، وضع ميزانية محدودة، أونلاين، مشروع محلي، ستارت أب، عمل حر، دخل سلبي، اكتشاف فرص، تحسين مشروع قائم، وإطلاق.'],
      ['خطة في 21 قسم', 'الفكرة، العميل المستهدف، السوق والمنافسين، العرض، التسعير، التكاليف، نقطة التعادل، خطة التسويق، خطة التنفيذ، المخاطر، مؤشرات القياس، وأقسام تانية بتتبني من مدخلاتك.'],
      ['محفوظة ومرتبة', 'كل خطة بتتحفظ في «مشاريعي» وبتفتح تاني في أي وقت بكل أقسامها، وتقدر تصدّرها PDF أو CSV وتشاركها.'],
    ],
    steps: [
      'اكتب فكرتك في جملة، ومين العميل اللي هتخدمه.',
      'حدد قناتك (واتساب، فيسبوك، محل، موقع)، ورأس المال أو الميزانية المتاحة.',
      'اختار الوضع اللي يناسب مرحلتك: فكرة، تجربة، أو مشروع شغال.',
      'اقرأ الخطة، عدّل الأرقام اللي مش دقيقة، واحفظها في مشاريعي.',
    ],
    limits: 'الخطة مسودة عمل مبنية على أرقامك إنت، مش بيانات سوق حقيقية ولا ضمان للربح. راجع أرقام السوق والتكاليف بنفسك قبل أي قرار أو التزام مالي.',
    faq: [
      ['هل باني الأعمال مجاني؟', 'تقدر تعمل حساب مجاني وتجرب. التوليد الكامل والاحترافي بيستهلك كريدت من رصيدك، والباقات مدفوعة تبدأ من 99 جنيه شهريًا.'],
      ['الخطة بتطلع بأرقام جاهزة؟', 'لأ. الأرقام بتيجي من مدخلاتك أو من حسابات رياضية على مدخلاتك (زي نقطة التعادل والهامش)، وأي تقدير بيظهر كتقدير.'],
      ['أقدر أعدّل الخطة بعد ما أحفظها؟', 'أيوه، الخطة بتتحفظ في مشاريعي وبتفتح تاني بكل أقسامها، وتقدر تعيد التوليد بمدخلات محدّثة.'],
    ],
    cta: '/#/new',
    ctaLabel: 'ابدأ خطة مشروع',
  },
  'admin-assistant': {
    name: 'المساعد الإداري',
    nameEn: 'Admin Assistant',
    desc: 'المساعد الإداري في إدارة بيجمع المهام والعملاء والمستندات والمجلس في مكان واحد، عشان تدير التشغيل اليومي من غير ما تلف بين ملفات.',
    h1: 'المساعد الإداري: التشغيل اليومي في مكان واحد',
    intro: 'بدل ما المهام في ورقة والعملاء في الموبايل والمستندات في مجلد، المساعد الإداري بيلمّهم في منصة واحدة مربوطة بمشروعك: تاسكات، سجل عملاء، مستندات، ومجلس مراجعة للقرارات.',
    what: [
      ['المهام', 'تكتب المهمة وموعدها وحالتها، وتشوف اللي متأخر واللي خلص في الداشبورد.'],
      ['سجل العملاء', 'بيانات العميل، آخر تواصل، وملاحظاتك عنه، مرتبطة بمشروعك عشان تعرف كل عميل جاي منين.'],
      ['المستندات', 'عروض الأسعار والعروض والعقود بتتولد من بياناتك وتتحفظ مع المشروع.'],
      ['المجلس', 'مساحة لمراجعة قرار قبل ما تنفذه: تكتب القرار والسبب والمخاطر وتشوف رأي المستشار.'],
    ],
    steps: [
      'افتح مشروعك من «مشاريعي».',
      'ضيف عملاءك ومهامك من نفس الصفحة.',
      'ولّد المستند اللي محتاجه من بيانات العميل.',
      'راجع كل أسبوع: المهام المتأخرة، العملاء اللي محتاجين متابعة، والقرارات المعلّقة.',
    ],
    limits: 'المنصة مش بتبعت إيميلات أو رسائل واتساب نيابة عنك، ومفيش أي تواصل تلقائي مع عملائك. كل حاجة بتكتبها أو بتولّدها إنت بتراجعها قبل ما تستخدمها.',
    faq: [
      ['في ربط تلقائي بواتساب أو الإيميل؟', 'لأ. المنصة بتنظم بياناتك ومستنداتك، والتواصل مع العميل بيفضل بإيدك من قناتك.'],
      ['بيانات عملائي فين؟', 'محفوظة في حسابك على المنصة، وكل حساب بيشوف بياناته بس.'],
      ['ينفع أشتغل على أكتر من مشروع؟', 'أيوه، كل مشروع ليه مهامه وعملاؤه ومستنداته، وتقدر تتنقل بينهم.'],
    ],
    cta: '/#/crm',
    ctaLabel: 'افتح سجل العملاء',
  },
  'finance-assistant': {
    name: 'المساعد المالي',
    nameEn: 'Finance Assistant',
    desc: 'المساعد المالي في إدارة بيسجل إيراداتك ومصروفاتك ويحسب الربح والهامش ونقطة التعادل بأرقامك، بالعملة اللي تختارها.',
    h1: 'المساعد المالي: أرقامك واضحة كل شهر',
    intro: 'القسم المالي بيسجّل الإيرادات والمصروفات وبيحوّلها لأرقام تفهمها: إجمالي الربح، صافي الربح، الهامش، ونقطة التعادل. كل الحساب على الأرقام اللي إنت دخّلتها، والعملة اللي بتختارها (الجنيه المصري افتراضيًا).',
    what: [
      ['سجل إيرادات ومصروفات', 'كل حركة بتاريخها ونوعها، عشان تعرف الشهر رايح فين.'],
      ['حسابات مباشرة', 'إجمالي الربح، صافي الربح، هامش الربح، ونقطة التعادل بالوحدات وبالقيمة.'],
      ['تصدير', 'تقدر تصدّر أرقامك CSV وتفتحها في إكسل.'],
      ['أدوات مجانية مساعدة', 'حاسبات الأرباح والتكاليف والتسعير شغالة بدون تسجيل على /tools.'],
    ],
    steps: [
      'سجّل إيرادات الشهر ومصروفاته.',
      'اقرأ ملخص الربح والهامش.',
      'احسب نقطة التعادل بأسعارك وتكاليفك.',
      'قارن الشهر باللي قبله بنفس طريقة التقسيم.',
    ],
    limits: 'المساعد المالي أداة تنظيم وحساب، مش بديل عن محاسب قانوني، ومفيش ربط بنكي تلقائي ولا إقرارات ضريبية. راجع أرقامك مع محاسبك قبل أي إقرار.',
    faq: [
      ['فيه ربط بحسابي البنكي؟', 'لأ. إنت اللي بتسجل الأرقام، والمنصة بتحسب عليها.'],
      ['الحسابات بتتم فين؟', 'في المنصة على بيانات حسابك، وبتظهر لك إنت بس.'],
      ['العملة؟', 'بتختار عملة مشروعك، والحسابات بتتم بيها من غير تحويل تلقائي.'],
    ],
    cta: '/#/finance',
    ctaLabel: 'افتح القسم المالي',
  },
  'marketing-studio': {
    name: 'استوديو التسويق',
    nameEn: 'Marketing Studio',
    desc: 'استوديو التسويق بيكتب خطة حملة وأدوات تسويق جاهزة كمسودات تراجعها قبل النشر. كل توليد بيستهلك كريدت واحد.',
    h1: 'استوديو التسويق: خطة حملة ومسودات جاهزة',
    intro: 'الاستوديو بياخد بيانات مشروعك وبيطلع خطة حملة مرتبة، ومعاها أدوات تسويق جاهزة تكتب بيها أسرع: عناوين، منشورات، رسائل، وأفكار محتوى. كل اللي بيطلع مسودة، وإنت اللي بتراجعها وتنشرها.',
    what: [
      ['خطة حملة', 'الهدف، الجمهور، الرسالة، القنوات، والميزانية المقترحة على أساس أرقامك.'],
      ['أدوات تسويق', 'مولّدات بتطلع مسودات نصية جاهزة للتعديل، مش منشورات نهائية.'],
      ['مرتبطة بمشروعك', 'الخطة بتتبني على فكرتك وجمهورك وقناتك اللي كتبتهم في المشروع.'],
    ],
    steps: [
      'افتح مشروعك وتأكد إن بيانات الجمهور والقناة مكتوبة.',
      'روح لاستوديو التسويق واختار اللي محتاجه: خطة أو أداة.',
      'راجع المسودة وعدّل النبرة والتفاصيل.',
      'انشرها بنفسك من قناتك، ورجّع سجّل النتيجة.',
    ],
    limits: 'الاستوديو مش بينشر ولا بيبعت أي حاجة نيابة عنك، ومفيش أي ربط بحسابات السوشيال. كل نص مسودة تحتاج مراجعة بشرية قبل النشر.',
    faq: [
      ['بيستهلك كام؟', 'كل توليد بيستهلك كريدت واحد من رصيدك.'],
      ['بينشر لوحده؟', 'لأ، نهائيًا. مفيش نشر أو إرسال تلقائي.'],
      ['النصوص جاهزة للنشر زي ما هي؟', 'لأ، هي مسودات. راجعها وعدّل النبرة والتفاصيل قبل النشر.'],
    ],
    cta: '/#/studio',
    ctaLabel: 'افتح الاستوديو',
  },
  'document-generator': {
    name: 'مولّد المستندات',
    nameEn: 'Document Generator',
    desc: 'مولّد المستندات بيعمل عرض سعر أو عرض عمل أو عقد خدمات من بياناتك، بإجماليات محسوبة صح، وتصدّره وتعدّله قبل الاستخدام.',
    h1: 'مولّد المستندات: عرض سعر أو عقد من بياناتك',
    intro: 'بتكتب اسمك واسم العميل ونطاق العمل والبنود والأسعار، والمولّد بيرتبهم في مستند منظم ويحسب الإجماليات. المستند بيتحفظ مع مشروعك وتقدر تعدّله أو تصدّره.',
    what: [
      ['ثلاثة أنواع', 'عرض سعر، عرض عمل / مقترح، وعقد خدمات.'],
      ['حساب إجمالي صحيح', 'كل بند بسعره وكميته، والإجمالي بيتحسب حساب رياضي على أرقامك.'],
      ['تحفظ وتصدّر', 'المستند بيتحفظ مع المشروع، وتقدر تنزّله وتعدّله براحتك.'],
    ],
    steps: [
      'اختار نوع المستند.',
      'اكتب بياناتك وبيانات العميل ونطاق العمل.',
      'ضيف البنود بالشكل: الوصف | الكمية | سعر الوحدة.',
      'راجع الإجمالي، نزّل المستند، وعدّله لو محتاج.',
    ],
    limits: 'العقد اللي بيتولد نموذج عام مش استشارة قانونية، وممكن ما يناسبش حالتك أو قوانين بلدك. راجعه مع محامي قبل التوقيع، وراجع كل رقم قبل ما تبعته لعميل.',
    faq: [
      ['المستند بيتبعت للعميل تلقائي؟', 'لأ. بيتولد عندك إنت، وإنت اللي بتبعته من قناتك.'],
      ['بيحسب الضريبة؟', 'الإجمالي بيتحسب على البنود اللي بتدخلها. أي ضريبة أو خصم زوّدها بنفسك في البنود لو محتاجها.'],
      ['العقد ملزم قانونيًا؟', 'النموذج نقطة بداية منظمة، لكنه مش استشارة قانونية. راجعه مع محامي قبل التوقيع.'],
    ],
    cta: '/#/documents',
    ctaLabel: 'افتح المستندات',
  },
  'advisor': {
    name: 'المستشار',
    nameEn: 'Advisor',
    desc: 'المستشار مساعد محادثة جوه إدارة: تسأله عن فكرتك وأسعارك وتسويقك وخطتك، ويرد على أساس بيانات مشروعك اللي إنت دخّلتها.',
    h1: 'المستشار: اسأل عن مشروعك واقرا رد مرتبط ببياناتك',
    intro: 'المستشار مساعد محادثة جوه المنصة، بيعرف بيانات مشروعك اللي كتبتها (الفكرة، الجمهور، القناة، الأرقام) وبيستخدمها في رده. تسأله سؤال محدد وتاخد إجابة مرتبة تقدر تنفذها، وتقدر تسأل تاني وتفصّل أكتر.',
    what: [
      ['أسئلة محددة', '«أرفع سعري إزاي من غير ما أخسر عملائي؟» أو «أبدأ منين أول شهر؟» — سؤال واضح بياخد رد أنفع.'],
      ['مرتبط بمشروعك', 'الرد بيبني على بيانات مشروعك، مش كلام عام.'],
      ['قرارات موثقة', 'تقدر تحوّل القرار لخطوة في المجلس أو مهمة في المهام.'],
    ],
    steps: [
      'افتح مشروعك.',
      'اسأل سؤالك في المساعد.',
      'راجع الرد واختار الخطوة اللي هتنفذها.',
      'سجّلها كمهمة أو قرار في المجلس.',
    ],
    limits: 'ردود المستشار تقديرية ومولّدة، ومش نصيحة قانونية أو مالية أو ضريبية معتمدة. كل رسالة بتخصم رصيد واحد من رصيدك، فاسأل سؤال محدد.',
    faq: [
      ['كل رسالة بتاخد كريدت؟', 'أيوه، كل رسالة بتخصم رصيد واحد.'],
      ['الرد بيبقى على أساس بياناتي؟', 'أيوه، المستشار بيقرأ بيانات مشروعك اللي إنت كتبتها ويبني عليها.'],
      ['ينفع أعتمد على رده كقرار نهائي؟', 'لأ. هو مسودة تفكير وترتيب أفكار، والقرار النهائي ليك بعد ما تراجع الأرقام.'],
    ],
    cta: '/#/advisor',
    ctaLabel: 'اسأل المستشار',
  },
};

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const CSS = `
.sv-wrap{max-width:880px;margin:0 auto;padding:28px 18px 60px}
.sv-wrap h1{font-size:1.6rem;line-height:1.5;margin:10px 0 14px}
.sv-wrap h2{font-size:1.15rem;margin:26px 0 10px}
.sv-wrap p{line-height:1.9}
.sv-card{background:#0d2547;border:1px solid rgba(201,162,39,.35);border-radius:16px;padding:20px;margin:18px 0}
.sv-card h3{margin:0 0 6px;font-size:1.02rem;color:#e5c65c}
.sv-card p{margin:0 0 14px}
.sv-steps{line-height:2;padding-inline-start:22px}
.sv-note{font-size:.85rem;color:#9fb0cc;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:14px;margin:18px 0}
.sv-nav{display:flex;gap:14px;flex-wrap:wrap;font-size:.9rem;margin-top:26px;padding-top:16px;border-top:1px solid rgba(255,255,255,.12)}
.sv-nav a{color:#e5c65c;text-decoration:none}
details{background:rgba(255,255,255,.04);border-radius:10px;padding:12px 14px;margin:8px 0}
summary{cursor:pointer;font-weight:600}
`;

function head(slug, s, extraLd) {
  const url = SITE + '/services/' + slug;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(s.name)} | ${esc(s.nameEn)} — EDARA | إدارة</title>
<meta name="description" content="${esc(s.desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(s.name)} — EDARA | إدارة">
<meta property="og:description" content="${esc(s.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/brand/6-og.png">
<meta property="og:site_name" content="EDARA | إدارة">
<meta property="og:locale" content="ar_EG">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(s.name)} — EDARA | إدارة">
<meta name="twitter:description" content="${esc(s.desc)}">
<meta name="twitter:image" content="${SITE}/brand/6-og.png">
<link rel="icon" href="/brand/2-favicon.svg" type="image/svg+xml">
<link rel="icon" href="/brand/9-favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/brand/7-icon-192.png">
<link rel="stylesheet" href="/css/style.css">
<script type="application/ld+json">${JSON.stringify(extraLd.service)}</script>
<script type="application/ld+json">${JSON.stringify(extraLd.faq)}</script>
<style>${CSS}</style>
</head>`;
}

function page(slug, s) {
  const url = SITE + '/services/' + slug;
  const service = {
    '@context': 'https://schema.org', '@type': 'Service',
    name: s.name + ' | EDARA', serviceType: s.nameEn, url,
    description: s.desc, areaServed: 'EG', availableLanguage: 'ar',
    provider: { '@type': 'Organization', name: 'EDARA | إدارة', url: SITE },
  };
  const faq = {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: s.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
  const others = Object.keys(SERVICES).filter((k) => k !== slug)
    .map((k) => `<a href="/services/${k}">${esc(SERVICES[k].name)}</a>`).join('\n    ');
  return `${head(slug, s, { service, faq })}
<body>
<header id="topbar">
  <a class="brand" href="/" aria-label="EDARA | إدارة"><img src="/brand/1-icon.svg" alt="" width="34" height="34"><span class="bn"><b>EDARA</b><i></i><b class="bar">إدارة</b></span></a>
  <div class="top-actions"><a class="btn ghost sm" href="/#/login">دخول</a> <a class="btn sm" href="/#/register">حساب مجاني</a></div>
</header>
<main class="sv-wrap">
  <nav style="font-size:.85rem;color:#9fb0cc" aria-label="مسار التنقل"><a href="/" style="color:#e5c65c;text-decoration:none">الرئيسية</a> ← <a href="/services" style="color:#e5c65c;text-decoration:none">الخدمات</a> ← ${esc(s.name)}</nav>
  <h1>${esc(s.h1)}</h1>
  <p>${esc(s.intro)}</p>
  <h2>اللي بتعمله</h2>
  ${s.what.map(([h, p]) => `<div class="sv-card"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('\n  ')}
  <h2>إزاي تبدأ</h2>
  <ol class="sv-steps">${s.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
  <h2>حدود واضحة</h2>
  <p class="sv-note">${esc(s.limits)}</p>
  <h2>أسئلة شائعة</h2>
  ${s.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n  ')}
  <h2>ابدأ من هنا</h2>
  <p><a class="btn" href="${s.cta}">${esc(s.ctaLabel)}</a> <a class="btn ghost" href="/#/pricing">الأسعار</a></p>
  <p style="font-size:.9rem;color:#9fb0cc">الباقة الأساسية 99 جنيه شهريًا، وباقة بلس 249 جنيه شهريًا، وفي حساب مجاني تقدر تجرب بيه. الدفع مراجعة يدوية: تحويل فودافون كاش أو إنستاباي، وبعد المراجعة بيتفعّل رصيدك.</p>
  <nav class="sv-nav" aria-label="خدمات تانية">
    <a href="/services">كل الخدمات</a>
    ${others}
    <a href="/tools">الأدوات المجانية</a>
    <a href="/privacy">الخصوصية</a>
    <a href="/terms">الشروط</a>
  </nav>
  <p style="font-size:.82rem;color:#9fb0cc;margin-top:10px">كل المخرجات في إدارة تقديرات ومسودات مبنية على بياناتك، مش وعود بنتائج ولا نصيحة قانونية أو مالية معتمدة. © EDARA | إدارة</p>
</main>
</body>
</html>`;
}

function indexPage() {
  const ld = {
    '@context': 'https://schema.org', '@type': 'ItemList',
    itemListElement: Object.keys(SERVICES).map((k, i) => ({
      '@type': 'ListItem', position: i + 1, name: SERVICES[k].name, url: SITE + '/services/' + k,
    })),
  };
  const items = Object.keys(SERVICES).map((k) => {
    const s = SERVICES[k];
    return `<div class="sv-card"><h3><a href="/services/${k}" style="color:#e5c65c;text-decoration:none">${esc(s.name)}</a></h3><p>${esc(s.desc)}</p><p><a class="btn ghost sm" href="/services/${k}">التفاصيل</a></p></div>`;
  }).join('\n  ');
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>خدمات إدارة — EDARA | إدارة</title>
<meta name="description" content="ست خدمات في منصة إدارة: باني الأعمال، المساعد الإداري، المساعد المالي، استوديو التسويق، مولّد المستندات، والمستشار.">
<link rel="canonical" href="${SITE}/services">
<meta property="og:type" content="website">
<meta property="og:title" content="خدمات إدارة — EDARA | إدارة">
<meta property="og:description" content="ست خدمات في منصة إدارة: باني الأعمال، المساعد الإداري، المساعد المالي، استوديو التسويق، مولّد المستندات، والمستشار.">
<meta property="og:url" content="${SITE}/services">
<meta property="og:image" content="${SITE}/brand/6-og.png">
<meta property="og:site_name" content="EDARA | إدارة">
<link rel="icon" href="/brand/2-favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/style.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>${CSS}</style>
</head>
<body>
<header id="topbar">
  <a class="brand" href="/" aria-label="EDARA | إدارة"><img src="/brand/1-icon.svg" alt="" width="34" height="34"><span class="bn"><b>EDARA</b><i></i><b class="bar">إدارة</b></span></a>
  <div class="top-actions"><a class="btn ghost sm" href="/#/login">دخول</a> <a class="btn sm" href="/#/register">حساب مجاني</a></div>
</header>
<main class="sv-wrap">
  <nav style="font-size:.85rem;color:#9fb0cc" aria-label="مسار التنقل"><a href="/" style="color:#e5c65c;text-decoration:none">الرئيسية</a> ← الخدمات</nav>
  <h1>خدمات إدارة</h1>
  <p>ست خدمات بتشتغل مع بعض على نفس مشروعك: تبني الخطة، تدير التشغيل، تحسب الأرقام، تكتب التسويق، تجهّز المستندات، وتسأل مستشار. كل واحدة ليها صفحة بتوضح اللي بتعمله وحدودها.</p>
  ${items}
  <p style="font-size:.82rem;color:#9fb0cc;margin-top:18px">كل المخرجات تقديرات ومسودات مبنية على بياناتك. © EDARA | إدارة</p>
</main>
</body>
</html>`;
}

export async function onRequestGet(context) {
  const p = context.params.path;
  const slug = Array.isArray(p) ? p[0] : p;
  const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' };
  if (!slug) return new Response(indexPage(), { headers });
  const s = SERVICES[slug];
  if (!s) return new Response('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>الصفحة غير موجودة — EDARA | إدارة</title><link rel="stylesheet" href="/css/style.css"></head><body><main class="sv-wrap"><h1>الصفحة غير موجودة</h1><p>الخدمة اللي بتدور عليها مش موجودة. <a href="/services" style="color:#e5c65c">شوف كل الخدمات</a>.</p></main></body></html>', { status: 404, headers });
  return new Response(page(slug, s), { headers });
}

export async function onRequest(context) {
  if (context.request.method === 'GET' || context.request.method === 'HEAD') return onRequestGet(context);
  return new Response('Method Not Allowed', { status: 405 });
}
