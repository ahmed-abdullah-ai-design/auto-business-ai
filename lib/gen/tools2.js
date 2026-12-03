// AI Business Tools 14-25
const L = (lang, ar, en) => lang === 'ar' ? ar : en;
const S = (heading, body) => ({ heading, ...body });

function contentCalendar(inp, lang) {
  const weeks = [1, 2, 3, 4].map(w => ({
    week: L(lang, `الأسبوع ${w}`, `Week ${w}`),
    posts: [
      L(lang, 'منشور تعليمي (مشكلة/حل)', 'Educational post (problem/solution)'),
      L(lang, 'منشور إثبات (نتيجة/رأي عميل)', 'Proof post (result/testimonial)'),
      L(lang, 'منشور تفاعلي (سؤال/استطلاع)', 'Engagement post (question/poll)'),
    ],
  }));
  return { title: L(lang, `تقويم محتوى: ${inp.topic || 'مشروعك'}`, `Content Calendar: ${inp.topic || 'your business'}`), sections: [
    S(L(lang, 'خطة شهر (3 منشورات أسبوعيًا)', 'One-month plan (3 posts/week)'), { points: weeks.map(w => `${w.week}: ${w.posts.join(' | ')}`) }),
    S(L(lang, 'قاعدة التوزيع', 'Mix rule'), { text: L(lang, '40% تعليمي، 30% إثبات، 20% تفاعلي، 10% بيع مباشر.', '40% educational, 30% proof, 20% engagement, 10% direct selling.') }),
  ]};
}

function productDescription(inp, lang) {
  const p = inp.product || L(lang, 'المنتج', 'the product');
  return { title: L(lang, `وصف منتج: ${p}`, `Product Description: ${p}`), sections: [
    S(L(lang, 'الوصف القصير', 'Short description'), { text: L(lang, `${p}: ${inp.benefit || 'حل عملي يوفر وقتك وجهدك'}. ${inp.audience ? 'مصمم خصيصًا لـ' + inp.audience + '.' : ''}`, `${p}: ${inp.benefit || 'a practical solution that saves time and effort'}.${inp.audience ? ' Designed for ' + inp.audience + '.' : ''}`) }),
    S(L(lang, 'الوصف التسويقي', 'Marketing description'), { text: L(lang, `مع ${p} ستحصل على ${inp.benefit || 'نتيجة واضحة'} بدون ${inp.pain || 'تعقيد'}. ${inp.features ? 'المميزات: ' + inp.features : ''}`, `With ${p} you get ${inp.benefit || 'a clear result'} without ${inp.pain || 'complexity'}.${inp.features ? ' Features: ' + inp.features : ''}`) }),
    S(L(lang, 'نقاط البيع', 'Bullet points'), { points: (inp.features || L(lang, 'سهل الاستخدام, نتيجة سريعة, دعم مستمر', 'easy to use, fast results, ongoing support')).split(/[,،]/).map(s => s.trim()) }),
  ]};
}

function customerPersona(inp, lang) {
  return { title: L(lang, 'شخصية العميل المثالي', 'Customer Persona'), sections: [
    S(L(lang, 'الملف', 'Profile'), { table: { headers: [L(lang, 'البند', 'Attribute'), L(lang, 'الوصف', 'Description')], rows: [
      [L(lang, 'الاسم التمثيلي', 'Persona name'), inp.persona_name || L(lang, 'عميل نموذجي', 'Typical customer')],
      [L(lang, 'العمر/الفئة', 'Age/segment'), inp.age || L(lang, '25-40', '25-40')],
      [L(lang, 'الموقع', 'Location'), inp.location || inp.country || '—'],
      [L(lang, 'الهدف', 'Goal'), inp.goal || L(lang, 'يحل مشكلة محددة بسرعة', 'solve a specific problem fast')],
      [L(lang, 'أكبر إحباط', 'Top frustration'), inp.pain || L(lang, 'الحلول الحالية معقدة أو غالية', 'current solutions are complex or expensive')],
      [L(lang, 'أين يقضي وقته', 'Where they spend time'), inp.channels || L(lang, 'سوشيال ميديا ومجموعات المجال', 'social media and niche groups')],
    ]}}),
    S(L(lang, 'رسالة تسويقية مناسبة', 'Fitting message'), { text: L(lang, 'خاطب هدفه الأول وإحباطه الأول بجملة واحدة، لا بقائمة مميزات.', 'Address their top goal and top frustration in one sentence, not a feature list.') }),
  ]};
}

function salesStrategy(inp, lang) {
  return { title: L(lang, 'استراتيجية المبيعات', 'Sales Strategy'), sections: [
    S(L(lang, 'قمع المبيعات', 'Sales funnel'), { points: [
      L(lang, 'وعي: محتوى يحل مشكلة صغيرة مجانًا', 'Awareness: free content solving a small problem'),
      L(lang, 'اهتمام: عرض تجريبي أو استشارة مجانية قصيرة', 'Interest: trial or short free consultation'),
      L(lang, 'قرار: عرض واضح بسعر ومدة محددة', 'Decision: clear offer with price and timeframe'),
      L(lang, 'احتفاظ: متابعة بعد أسبوع وطلب رأي', 'Retention: one-week follow-up and feedback request'),
    ]}),
    S(L(lang, 'نص الاعتراضات الشائعة', 'Common objections'), { points: [
      L(lang, '"غالي": قارنه بتكلفة عدم حل المشكلة', '"Too expensive": compare to the cost of not solving the problem'),
      L(lang, '"هفكر": حدد موعد متابعة واضح بدل الانتظار', '"I\'ll think about it": set a concrete follow-up instead of waiting'),
    ]}),
  ]};
}

function businessEmail(inp, lang) {
  return { title: L(lang, 'بريد أعمال', 'Business Email'), sections: [
    S(L(lang, 'الموضوع', 'Subject'), { text: inp.subject || L(lang, `بخصوص: ${inp.purpose || 'تعاون محتمل'}`, `Re: ${inp.purpose || 'potential collaboration'}`) }),
    S(L(lang, 'النص', 'Body'), { text: L(lang,
`مرحبًا ${inp.recipient || 'أستاذ/ة'}،

أكتب إليك بخصوص ${inp.purpose || 'فرصة تعاون بيننا'}. ${inp.detail || ''}

هل يناسبك ${inp.ask || 'مكالمة قصيرة هذا الأسبوع'}؟

مع خالص التحية،
${inp.sender || ''}`,
`Hi ${inp.recipient || ''},

I'm reaching out about ${inp.purpose || 'a potential collaboration'}. ${inp.detail || ''}

Would ${inp.ask || 'a short call this week'} work for you?

Best regards,
${inp.sender || ''}`) }),
  ]};
}

function websiteContent(inp, lang) {
  const b = inp.business || L(lang, 'مشروعك', 'your business');
  return { title: L(lang, `محتوى موقع: ${b}`, `Website Content: ${b}`), sections: [
    S(L(lang, 'العنوان الرئيسي (Hero)', 'Hero headline'), { text: L(lang, `${b}: ${inp.value || 'الحل الأبسط لمشكلتك'}`, `${b}: ${inp.value || 'the simplest fix for your problem'}`) }),
    S(L(lang, 'العنوان الفرعي', 'Subheadline'), { text: L(lang, `لـ${inp.audience || 'عملائنا'} — بدون تعقيد، وبتكلفة واضحة.`, `For ${inp.audience || 'our customers'} — no complexity, clear pricing.`) }),
    S(L(lang, 'أقسام الصفحة', 'Page sections'), { points: [
      L(lang, 'كيف يعمل (3 خطوات)', 'How it works (3 steps)'),
      L(lang, 'المميزات الأساسية', 'Core benefits'),
      L(lang, 'آراء العملاء (حقيقية فقط)', 'Testimonials (genuine only)'),
      L(lang, 'الأسعار', 'Pricing'),
      L(lang, 'الأسئلة الشائعة', 'FAQ'),
      L(lang, 'دعوة لاتخاذ إجراء', 'Call to action'),
    ]}),
  ]};
}

function businessProposal(inp, lang) {
  return { title: L(lang, 'عرض أعمال', 'Business Proposal'), sections: [
    S(L(lang, 'المقدمة', 'Introduction'), { text: L(lang, `إلى ${inp.client || 'العميل'}: بناءً على احتياجكم في ${inp.need || 'المجال'}، نقدم هذا العرض.`, `To ${inp.client || 'the client'}: based on your need in ${inp.need || 'this area'}, we submit this proposal.`) }),
    S(L(lang, 'نطاق العمل', 'Scope'), { points: (inp.scope || L(lang, 'تحليل الوضع الحالي, خطة تنفيذ, متابعة شهرية', 'current-state analysis, execution plan, monthly follow-up')).split(/[,،]/).map(s => s.trim()) }),
    S(L(lang, 'الجدول والتكلفة', 'Timeline & cost'), { points: [ L(lang, `المدة: ${inp.timeline || '4-6 أسابيع'}`, `Timeline: ${inp.timeline || '4-6 weeks'}`), L(lang, `التكلفة: ${inp.cost || 'تحدد بعد جلسة الاكتشاف'}`, `Cost: ${inp.cost || 'set after a discovery call'}`) ] }),
  ]};
}

function businessPresentation(inp, lang) {
  return { title: L(lang, 'هيكل عرض تقديمي', 'Presentation Outline'), sections: [
    S(L(lang, 'الشرائح', 'Slides'), { points: [
      '1. ' + L(lang, 'الغلاف: الاسم والشعار النصي', 'Cover: name and tagline'),
      '2. ' + L(lang, 'المشكلة', 'The problem'),
      '3. ' + L(lang, 'الحل وطريقة العمل', 'Solution and how it works'),
      '4. ' + L(lang, 'السوق والجمهور', 'Market and audience'),
      '5. ' + L(lang, 'نموذج الإيراد', 'Revenue model'),
      '6. ' + L(lang, 'الخطة والجدول', 'Plan and timeline'),
      '7. ' + L(lang, 'المطلوب من الحاضرين', 'The ask'),
    ]}),
  ]};
}

function pitchDeck(inp, lang) {
  return { title: L(lang, 'مخطط Pitch Deck', 'Pitch Deck Plan'), sections: [
    S(L(lang, 'الشرائح العشر', 'The ten slides'), { points: [
      '1. ' + L(lang, 'المشكلة بقصة حقيقية', 'Problem via a real story'),
      '2. ' + L(lang, 'الحل في جملة', 'Solution in one sentence'),
      '3. ' + L(lang, 'لماذا الآن', 'Why now'),
      '4. ' + L(lang, 'حجم السوق (بمصدر)', 'Market size (sourced)'),
      '5. ' + L(lang, 'المنتج', 'Product'),
      '6. ' + L(lang, 'نموذج العمل', 'Business model'),
      '7. ' + L(lang, 'الجرّ الحالي (أرقام حقيقية فقط)', 'Traction (real numbers only)'),
      '8. ' + L(lang, 'الفريق', 'Team'),
      '9. ' + L(lang, 'التوقعات المالية مع الافتراضات', 'Financials with stated assumptions'),
      '10. ' + L(lang, 'المطلوب وكيف سيُستخدم', 'The ask and use of funds'),
    ]}),
    S(L(lang, 'قاعدة', 'Rule'), { text: L(lang, 'لا تعرض رقمًا لا تستطيع الدفاع عن مصدره.', 'Never show a number you cannot source.') }),
  ]};
}

function roadmap(inp, lang) {
  return { title: L(lang, 'خارطة طريق المشروع', 'Project Roadmap'), sections: [
    S(L(lang, 'المراحل', 'Phases'), { table: { headers: [L(lang, 'المرحلة', 'Phase'), L(lang, 'المدة', 'Duration'), L(lang, 'الهدف', 'Goal')], rows: [
      [L(lang, 'التحقق', 'Validation'), L(lang, 'أسبوعان', '2 weeks'), L(lang, '5 محادثات مع عملاء محتملين', '5 prospect conversations')],
      [L(lang, 'MVP', 'MVP'), L(lang, '4 أسابيع', '4 weeks'), L(lang, 'أول نسخة تخدم عميلًا واحدًا', 'first version serving one customer')],
      [L(lang, 'الإطلاق', 'Launch'), L(lang, 'أسبوعان', '2 weeks'), L(lang, 'أول 10 عملاء', 'first 10 customers')],
      [L(lang, 'النمو', 'Growth'), L(lang, 'مستمر', 'Ongoing'), L(lang, 'مضاعفة ما يعمل', 'double down on what works')],
    ]}}),
  ]};
}

function riskAnalyzer(inp, lang) {
  return { title: L(lang, 'تحليل المخاطر', 'Risk Analysis'), sections: [
    S(L(lang, 'أبرز المخاطر', 'Top risks'), { table: { headers: [L(lang, 'الخطر', 'Risk'), L(lang, 'الاحتمال', 'Likelihood'), L(lang, 'التخفيف', 'Mitigation')], rows: [
      [L(lang, 'ضعف الطلب', 'Weak demand'), L(lang, 'متوسط', 'Medium'), L(lang, 'اختبار مسبق قبل الاستثمار', 'validate before investing')],
      [L(lang, 'منافسة سعرية', 'Price competition'), L(lang, 'مرتفع', 'High'), L(lang, 'تميّز بالخدمة لا بالسعر', 'differentiate on service, not price')],
      [L(lang, 'مشاكل سيولة', 'Cash-flow issues'), L(lang, 'متوسط', 'Medium'), L(lang, 'احتياطي 3 أشهر مصاريف', '3 months expense buffer')],
      [L(lang, 'مخاطر قانونية/تراخيص', 'Legal/licensing'), L(lang, 'حسب البلد', 'Country-dependent'), L(lang, 'استشارة محلية قبل الإطلاق', 'local consultation before launch')],
    ]}}),
    S(L(lang, 'ملاحظة', 'Note'), { text: L(lang, 'هذا تقييم استرشادي عام وليس مشورة قانونية أو مالية.', 'This is general guidance, not legal or financial advice.') }),
  ]};
}

function growthConsultant(inp, lang) {
  return { title: L(lang, 'مستشار النمو', 'Growth Consultant'), sections: [
    S(L(lang, 'تشخيص سريع', 'Quick diagnosis'), { points: [
      L(lang, `المرحلة الحالية: ${inp.stage || 'مبكرة'}`, `Current stage: ${inp.stage || 'early'}`),
      L(lang, `العائق الأكبر: ${inp.blocker || 'الوصول للعملاء'}`, `Biggest blocker: ${inp.blocker || 'customer acquisition'}`),
    ]}),
    S(L(lang, 'ثلاث خطوات تالية', 'Next three moves'), { points: [
      L(lang, 'ركّز على قناة واحدة أثبتت نتيجة ووسّعها', 'Focus on the one channel already working and scale it'),
      L(lang, 'ارفع متوسط قيمة العميل (باقات/إضافات)', 'Raise average customer value (bundles/add-ons)'),
      L(lang, 'اطلب إحالات من أسعد 10% من العملاء', 'Ask your happiest 10% for referrals'),
    ]}),
  ]};
}


function feasibilityStudy(inp, lang) {
  const idea = inp.idea || L(lang, 'مشروعك', 'your business');
  const market = inp.market || L(lang, 'السوق المستهدف', 'the target market');
  const cur = inp.currency || (lang === 'ar' ? 'جنيه' : 'EGP');
  const budget = Number(inp.budget || 0);
  const duration = inp.duration || L(lang, '3 شهور', '3 months');
  const team = inp.team || L(lang, 'مؤسس واحد', 'solo founder');
  const alloc = [
    [L(lang, 'تأسيس وتراخيص', 'Setup & licensing'), 10],
    [L(lang, 'منتج/مخزون أو أدوات', 'Product/stock or tools'), 40],
    [L(lang, 'تسويق وإطلاق', 'Marketing & launch'), 30],
    [L(lang, 'تشغيل', 'Operations'), 15],
    [L(lang, 'احتياطي طوارئ', 'Contingency reserve'), 5],
  ];
  const money = (pct) => budget ? `${Math.round(budget * pct / 100).toLocaleString('en')} ${cur} (${pct}%)` : `${pct}%`;
  return { title: L(lang, `دراسة جدوى: ${idea}`, `Feasibility study: ${idea}`), sections: [
    S(L(lang, 'الملخص التنفيذي', 'Executive summary'), { text: L(lang,
      `${idea}: مشروع يستهدف ${market}. هذه الدراسة تلخص الجدوى السوقية والفنية والمالية مع جدول تنفيذ زمني. الفريق المتوقع: ${team}. مدة التنفيذ: ${duration}.`,
      `${idea}: a business targeting ${market}. This study summarizes market, technical and financial feasibility with an execution timeline. Expected team: ${team}. Timeline: ${duration}.`) }),
    S(L(lang, 'دراسة السوق', 'Market study'), { points: [
      L(lang, `الجمهور: حدّد شريحة واحدة داخل ${market} وابدأ بها`, `Audience: pick one segment inside ${market} and start there`),
      L(lang, 'الطلب: تحقق منه بـ15 مقابلة أو صفحة هبوط تقيس الاهتمام قبل أي استثمار كبير', 'Demand: validate with 15 interviews or a landing page before any big spend'),
      L(lang, 'المنافسة: ادرس أقرب 3 منافسين (السعر، الخدمة، الشكاوى المتكررة) وابنِ ميزة واحدة واضحة', 'Competition: study the 3 closest competitors (price, service, repeated complaints) and build one clear edge'),
    ]}),
    S(L(lang, 'الدراسة الفنية', 'Technical study'), { points: [
      L(lang, `الموارد: ${team} + أدوات أساسية (متجر/صفحة، وسيلة استلام طلبات، وسيلة دفع)`, `Resources: ${team} + basics (store/page, order intake, payment method)`),
      L(lang, 'القدرة التشغيلية: ابدأ بسعة تخدم أول 10-20 عميلًا بجودة ثابتة ثم وسّع', 'Capacity: start with capacity for 10-20 customers at consistent quality, then scale'),
      L(lang, 'الموردون/الشركاء: اتفق مع بديلين لكل مورد حرج', 'Suppliers/partners: line up two options for every critical supplier'),
    ]}),
    S(L(lang, 'الدراسة المالية (افتراضات إرشادية قابلة للتعديل)', 'Financial study (editable guiding assumptions)'), { table: { headers: [L(lang, 'البند', 'Item'), L(lang, budget ? `التقدير من ميزانية ${budget.toLocaleString('en')} ${cur}` : 'النسبة الإرشادية', budget ? `Estimate from ${budget.toLocaleString('en')} ${cur} budget` : 'Guiding share'), L(lang, 'ملاحظة', 'Note')], rows: alloc.map(([item, pct]) => [item, money(pct), L(lang, 'عدّل النسبة حسب واقعك', 'Adjust to your reality')]) } }),
    S(L(lang, 'نموذج الإيراد ونقطة التعادل', 'Revenue model & break-even'), { points: [
      L(lang, 'حدّد مصدر الإيراد: بيع مباشر، اشتراك، أو عمولة', 'Define revenue: direct sale, subscription, or commission'),
      L(lang, 'نقطة التعادل = المصاريف الشهرية ÷ هامش الربح لكل عملية بيع. احسبها بأرقامك الفعلية', 'Break-even = monthly costs ÷ profit margin per sale. Compute it with your real numbers'),
      L(lang, 'لا نضمن ربحًا: هذه أطر حسابية وليست توقعات', 'No profit is guaranteed: these are calculation frames, not forecasts'),
    ]}),
    S(L(lang, 'الجدول الزمني للتنفيذ', 'Execution timeline'), { table: { headers: [L(lang, 'المرحلة', 'Phase'), L(lang, 'المدة', 'Duration'), L(lang, 'أهم مخرجاتها', 'Key outputs')], rows: [
      [L(lang, 'التحقق والتخطيط', 'Validation & planning'), L(lang, 'أسبوع 1-2', 'Weeks 1-2'), L(lang, 'مقابلات عملاء، اختبار طلب أولي، تحديد العرض', 'Customer interviews, first demand test, offer definition')],
      [L(lang, 'التأسيس', 'Setup'), L(lang, 'أسبوع 3-4', 'Weeks 3-4'), L(lang, 'تراخيص، هوية، قنوات البيع', 'Licensing, brand, sales channels')],
      [L(lang, 'النسخة الأولى', 'MVP'), L(lang, 'أسبوع 5-6', 'Weeks 5-6'), L(lang, 'أصغر نسخة قابلة للبيع', 'Smallest sellable version')],
      [L(lang, 'الإطلاق التجريبي', 'Soft launch'), L(lang, 'أسبوع 7-8', 'Weeks 7-8'), L(lang, 'أول 10 عملاء حقيقيين وملاحظاتهم', 'First 10 real customers and their feedback')],
      [L(lang, 'النمو', 'Growth'), L(lang, 'أسبوع 9-12', 'Weeks 9-12'), L(lang, 'قناة تسويق واحدة تعمل + تحسين التحويل', 'One working marketing channel + conversion tuning')],
    ]}}),
    S(L(lang, 'أبرز المخاطر', 'Top risks'), { points: [
      L(lang, 'ضعف الطلب: خفّفه باختبار مسبق قبل الاستثمار الكامل', 'Weak demand: mitigate by validating before full investment'),
      L(lang, 'نقص السيولة: لا تصرف أكثر من الخطة، واحتفظ باحتياطي', 'Cash shortage: stick to the plan and keep the reserve untouched'),
      L(lang, 'تأخر التنفيذ: راجع الجدول أسبوعيًا وعدّله', 'Delays: review the timeline weekly and adjust'),
    ]}),
    S(L(lang, 'إخلاء مسؤولية', 'Disclaimer'), { text: L(lang,
      'هذه الدراسة نموذج استرشادي مبني على مدخلاتك وبافتراضات عامة؛ الأرقام إرشادية وليست نصيحة مالية ولا ضمانًا للربح. راجع مختصًا محليًا قبل قرارات كبيرة.',
      'This study is a guiding model built from your inputs with general assumptions; numbers are indicative, not financial advice or a profit guarantee. Consult a local professional before major decisions.') }),
  ]};
}

module.exports = { contentCalendar, productDescription, customerPersona, salesStrategy, businessEmail, websiteContent, businessProposal, businessPresentation, pitchDeck, roadmap, riskAnalyzer, growthConsultant, feasibilityStudy };
