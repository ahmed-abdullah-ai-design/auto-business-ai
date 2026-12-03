// Business Generator modes A-J (Phase 3)
const L = (lang, ar, en) => lang === 'ar' ? ar : en;
const S = (heading, body) => ({ heading, ...body });

function quick(inp, lang) {
  return { title: L(lang, `خطة أولية: ${inp.idea}`, `Quick plan: ${inp.idea}`), sections: [
    S(L(lang, 'الفكرة في جملة', 'One-liner'), { text: L(lang, `${inp.idea} — يخدم ${inp.audience || 'شريحة محددة'} عبر ${inp.channel || 'قناة رقمية'}.`, `${inp.idea} — serving ${inp.audience || 'a defined segment'} via ${inp.channel || 'a digital channel'}.`) }),
    S(L(lang, 'أول 5 خطوات', 'First 5 steps'), { points: [
      L(lang, 'تحقق: اسأل 5 أشخاص من الجمهور المستهدف عن المشكلة', 'Validate: ask 5 target users about the problem'),
      L(lang, 'عرض أولي: صفحة واحدة توضح العرض وجمع قائمة انتظار', 'Landing: one-page offer + waitlist'),
      L(lang, 'أول عميل: قدّم الخدمة يدويًا لعميل واحد', 'First customer: serve one customer manually'),
      L(lang, 'سعّر: اطلب دفعة رمزية مبكرًا لاختبار الجدية', 'Price: ask for a small early payment to test intent'),
      L(lang, 'كرّر: حسّن بناءً على الملاحظات', 'Iterate on feedback'),
    ]}),
  ]};
}
function professional(inp, lang) {
  const { businessPlan } = require('./tools1');
  return businessPlan({ ...inp, title: inp.idea }, lang);
}
function lowBudget(inp, lang) {
  const budget = Number(inp.budget || 0);
  const ideas = [
    [L(lang, 'خدمات بمهارتك (تصميم/كتابة/ترجمة)', 'Skill services (design/writing/translation)'), 0],
    [L(lang, 'محتوى مدفوع (دورة/قوالب رقمية)', 'Paid content (course/templates)'), 50],
    [L(lang, 'وساطة محلية (توصيل بائع بمشتري)', 'Local brokerage (connect seller to buyer)'), 100],
    [L(lang, 'منتج رقمي بالطلب (طباعة عند الطلب)', 'Print-on-demand'), 200],
  ].filter(([, min]) => !budget || budget >= min);
  return { title: L(lang, `أفكار بميزانية ${inp.budget || 'منخفضة'} ${inp.currency || ''}`, `Ideas for budget ${inp.budget || 'low'} ${inp.currency || ''}`), sections: [
    S(L(lang, 'الفرص المناسبة لميزانيتك', 'Opportunities within budget'), { points: ideas.map(([i]) => i) }),
    S(L(lang, 'قاعدة', 'Rule'), { text: L(lang, 'بميزانية منخفضة، بِع وقتك ومهارتك أولاً ثم استثمر العائد.', 'With a low budget, sell your time and skill first, then reinvest the return.') }),
  ]};
}
function online(inp, lang) {
  return { title: L(lang, 'مولّد الأعمال أونلاين', 'Online Business Generator'), sections: [
    S(L(lang, 'نماذج مثبتة', 'Proven models'), { points: [
      L(lang, 'خدمة رقمية (استشارات/تنفيذ عن بُعد)', 'Digital service (remote consulting/delivery)'),
      L(lang, 'منتج رقمي (قوالب، دورات، أدوات)', 'Digital product (templates, courses, tools)'),
      L(lang, 'محتوى + رعايات/عمولات', 'Content + sponsorships/affiliate'),
      L(lang, 'تجارة إلكترونية متخصصة', 'Niche e-commerce'),
    ]}),
    S(L(lang, 'خطة تنفيذ مختصرة', 'Short execution plan'), { points: [
      L(lang, 'اختر نموذجًا واحدًا وجمهورًا واحدًا', 'Pick one model and one audience'),
      L(lang, 'ابنِ حضورًا على منصة واحدة أولاً', 'Build presence on one platform first'),
      L(lang, 'حوّل المتابعين لقائمة بريدية/واتساب', 'Convert followers to an email/WhatsApp list'),
    ]}),
  ]};
}
function local(inp, lang) {
  const place = [inp.city, inp.country].filter(Boolean).join(', ') || L(lang, 'منطقتك', 'your area');
  return { title: L(lang, `أفكار محلية: ${place}`, `Local ideas: ${place}`), sections: [
    S(L(lang, 'فرص محلية', 'Local opportunities'), { points: [
      L(lang, 'خدمات منزلية (تنظيف/صيانة/توصيل) بحجز أونلاين', 'Home services (cleaning/maintenance/delivery) with online booking'),
      L(lang, 'منتجات محلية بتوصيل سريع داخل المدينة', 'Local products with fast in-city delivery'),
      L(lang, 'تدريب/دروس خصوصية لمهارة مطلوبة محليًا', 'Tutoring in a locally demanded skill'),
    ]}),
    S(L(lang, 'خطوة أولى', 'First step'), { text: L(lang, 'ابحث في مجموعات فيسبوك المحلية عن أكثر طلب متكرر ثم قدّم حله.', 'Search local Facebook groups for the most repeated request, then serve it.') }),
  ]};
}
function startup(inp, lang) {
  return { title: L(lang, `خطة تطوير ستارتب: ${inp.idea || ''}`, `Startup plan: ${inp.idea || ''}`), sections: [
    S(L(lang, 'المراحل', 'Stages'), { points: [
      L(lang, 'Problem/Solution fit: 20 مقابلة عميل', 'Problem/Solution fit: 20 customer interviews'),
      L(lang, 'MVP: أصغر نسخة تحل المشكلة', 'MVP: smallest version that solves it'),
      L(lang, 'Product/Market fit: احتفاظ > 30% شهريًا', 'Product/Market fit: >30% monthly retention'),
      L(lang, 'Scale: قناة نمو قابلة للتكرار', 'Scale: a repeatable growth channel'),
    ]}),
    S(L(lang, 'مقاييس', 'Metrics'), { points: [ 'CAC / LTV', L(lang, 'معدل الاحتفاظ', 'Retention rate'), 'MRR' ] }),
  ]};
}
function freelancer(inp, lang) {
  const skill = inp.skill || L(lang, 'مهارتك', 'your skill');
  return { title: L(lang, `نموذج عمل حر: ${skill}`, `Freelance model: ${skill}`), sections: [
    S(L(lang, 'التموضع', 'Positioning'), { text: L(lang, `${skill} متخصصة لـ${inp.niche || 'شريحة واحدة'} بدل "أعمل أي حاجة".`, `${skill} specialized for ${inp.niche || 'one niche'} instead of "I do everything".`) }),
    S(L(lang, 'التسعير', 'Pricing'), { points: [ L(lang, 'باقة أساسية / متوسطة / شاملة', 'Basic / standard / premium packages'), L(lang, 'سعر بالمشروع لا بالساعة', 'Price per project, not per hour') ] }),
    S(L(lang, 'مصادر العملاء', 'Client sources'), { points: [ 'Upwork / Freelancer / مستقل / خمسات', L(lang, 'محتوى يعرض أعمالك على لينكدإن', 'Portfolio content on LinkedIn') ] }),
  ]};
}
function passiveIncome(inp, lang) {
  return { title: L(lang, 'محلل فرص الدخل شبه السلبي', 'Semi-Passive Income Analyzer'), sections: [
    S(L(lang, 'نماذج رقمية', 'Digital models'), { table: { headers: [L(lang, 'النموذج', 'Model'), L(lang, 'الجهد المبدئي', 'Upfront effort'), L(lang, 'الاستمرارية', 'Ongoing work')], rows: [
      [L(lang, 'قوالب وأدوات رقمية', 'Digital templates/tools'), L(lang, 'مرتفع', 'High'), L(lang, 'تحديث وتسويق', 'updates & marketing')],
      [L(lang, 'دورة تدريبية', 'Online course'), L(lang, 'مرتفع', 'High'), L(lang, 'دعم وتحديث', 'support & updates')],
      [L(lang, 'اشتراك محتوى/مجتمع', 'Content/community subscription'), L(lang, 'متوسط', 'Medium'), L(lang, 'محتوى دوري', 'recurring content')],
    ]}}),
    S(L(lang, 'تنبيه صادق', 'Honest note'), { text: L(lang, 'لا يوجد دخل "سلبي" بالكامل: كل نموذج يحتاج بناءً مكثفًا وصيانة مستمرة، ولا ضمان للعائد.', 'No income is fully passive: every model needs heavy upfront work and ongoing maintenance, and returns are never guaranteed.') }),
  ]};
}
function opportunityDiscovery(inp, lang) {
  return { title: L(lang, 'مستكشف الفرص', 'Opportunity Discovery'), sections: [
    S(L(lang, 'مصادر مراقبة للاتجاهات', 'Trend sources to watch'), { points: [
      'Google Trends: ' + L(lang, 'كلمات صاعدة في بلدك', 'rising queries in your country'),
      L(lang, 'مجموعات المجال: أكثر مشكلة تتكرر هذا الشهر', 'Niche groups: the most repeated problem this month'),
      'Product Hunt / G2: ' + L(lang, 'فئات أدوات جديدة تنمو', 'growing new tool categories'),
    ]}),
    S(L(lang, 'كيف تقيّم فرصة', 'How to score an opportunity'), { points: [
      L(lang, 'طلب واضح + قدرة دفع + وصول سهل = فرصة جيدة', 'Clear demand + ability to pay + easy reach = good opportunity'),
      L(lang, 'تحقق بمحادثات حقيقية قبل أي استثمار', 'Validate with real conversations before any spend'),
    ]}),
    S(L(lang, 'ملاحظة', 'Note'), { text: L(lang, 'لا نعرض "أبحاث سوق مؤكدة" بدون مصادر؛ استخدم أداة أبحاث السوق لجمع أرقام موثقة بتاريخها.', 'We do not present "verified market research" without sources; use the Market Research tool to gather cited figures.') }),
  ]};
}
function improvement(inp, lang) {
  return { title: L(lang, 'محرك تطوير الأعمال', 'Business Improvement Engine'), sections: [
    S(L(lang, 'تشخيص', 'Diagnosis'), { points: [
      L(lang, `النشاط: ${inp.business || '—'}`, `Business: ${inp.business || '—'}`),
      L(lang, `التحدي الحالي: ${inp.challenge || '—'}`, `Current challenge: ${inp.challenge || '—'}`),
    ]}),
    S(L(lang, 'اقتراحات عملية', 'Practical improvements'), { points: [
      L(lang, 'قِس أولاً: سجّل مصدر كل عميل جديد لمدة شهر', 'Measure first: log every new customer source for a month'),
      L(lang, 'أتمت ما يتكرر يوميًا (ردود، فواتير، متابعة)', 'Automate daily repeats (replies, invoicing, follow-up)'),
      L(lang, 'ارفع سعر أفضل خدمة 10% واختبر', 'Raise the price of your best service 10% and test'),
      L(lang, 'تواصل مع 5 عملاء سابقين بعرض عودة', 'Reach out to 5 past customers with a return offer'),
    ]}),
  ]};
}


function launchEngine(inp, lang) {
  const t1 = require('./tools1');
  const t2 = require('./tools2');
  const idea = inp.idea || '';
  const market = inp.market || L(lang, 'السوق المستهدف', 'the target market');
  const sections = [];
  let stage = 0;
  const add = (list) => { for (const s of list) { stage++; sections.push({ ...s, heading: `${stage}. ${s.heading}` }); } };

  add(quick({ idea, audience: inp.audience, channel: inp.channel }, lang).sections);
  add(t1.marketResearch({ industry: idea, country: market }, lang).sections);
  add(t1.competitorAnalyzer({ competitors: L(lang, `منافسين محليين في ${market}`, `local competitors in ${market}`), advantage: '' }, lang).sections);
  add(t1.brandIdentity({ product: idea, audience: inp.audience, value: '', values: '' }, lang).sections);
  add(t2.feasibilityStudy({ idea, market, budget: inp.budget, currency: inp.currency, duration: L(lang, '3 شهور', '3 months') }, lang).sections.filter(s => s.heading.includes('المالية') || s.heading.toLowerCase().includes('financial') || s.heading.includes('الإيراد') || s.heading.toLowerCase().includes('revenue')));
  add(t1.marketingPlan({ audience: inp.audience || market, channel: inp.channel || '' }, lang).sections);
  add(t2.roadmap({ project: idea }, lang).sections);

  stage++;
  sections.push({ heading: `${stage}. ` + L(lang, 'قائمة الإطلاق', 'Launch checklist'), points: [
    L(lang, 'تحديد العرض والسعر النهائي', 'Final offer and pricing set'),
    L(lang, 'صفحة/متجر جاهز لاستقبال الطلبات', 'Page/store ready to take orders'),
    L(lang, 'وسيلة دفع واستلام طلبات تعمل', 'Payment and order intake working'),
    L(lang, 'أول 3 منشورات تسويقية مجدولة', 'First 3 marketing posts scheduled'),
    L(lang, 'قائمة أول 20 عميل محتمل للتواصل المباشر', 'List of first 20 prospects for direct outreach'),
  ]});
  stage++;
  sections.push({ heading: `${stage}. ` + L(lang, 'خطة أول 30 يوم', 'First 30-day execution plan'), points: [
    L(lang, 'أسبوع 1: 15 مقابلة عميل + اختبار الطلب بصفحة هبوط', 'Week 1: 15 customer interviews + landing-page demand test'),
    L(lang, 'أسبوع 2: بناء أصغر نسخة قابلة للبيع', 'Week 2: build the smallest sellable version'),
    L(lang, 'أسبوع 3: أول 10 عملاء حقيقيين وجمع الملاحظات', 'Week 3: first 10 real customers, collect feedback'),
    L(lang, 'أسبوع 4: تحسين العرض والسعر بناءً على الملاحظات', 'Week 4: refine offer and pricing from feedback'),
  ]});
  stage++;
  sections.push({ heading: `${stage}. ` + L(lang, 'استراتيجية نمو 90 يوم', '90-day growth strategy'), points: [
    L(lang, 'شهر 2: قناة تسويق واحدة تركّز عليها + محتوى أسبوعي ثابت', 'Month 2: one focused marketing channel + steady weekly content'),
    L(lang, 'شهر 2: نظام إحالات بسيط لأول العملاء', 'Month 2: a simple referral loop for early customers'),
    L(lang, 'شهر 3: تحسين التحويل ورفع متوسط قيمة الطلب (باقات)', 'Month 3: conversion tuning and higher order value (bundles)'),
    L(lang, 'شهر 3: قرار التوسع مبني على أرقامك الفعلية لا التوقعات', 'Month 3: scaling decision based on your real numbers, not forecasts'),
  ]});
  stage++;
  sections.push({ heading: `${stage}. ` + L(lang, 'إخلاء مسؤولية', 'Disclaimer'), text: L(lang,
    'هذه الحزمة نموذج استرشادي مبني على مدخلاتك وبافتراضات عامة؛ ليست نصيحة مالية ولا ضمانًا للربح. عدّل كل قسم بما يناسب واقعك.',
    'This pack is a guiding model built from your inputs with general assumptions; it is not financial advice or a profit guarantee. Edit every section to fit your reality.') });

  return { title: L(lang, `حزمة الإطلاق: ${idea}`, `Launch pack: ${idea}`), sections };
}

module.exports = { quick, professional, lowBudget, online, local, startup, freelancer, passiveIncome, opportunityDiscovery, improvement, launchEngine };
