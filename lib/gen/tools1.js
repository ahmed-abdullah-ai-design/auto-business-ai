// AI Business Tools 1-13. Rule-based structured generators (bilingual ar/en).
// Each returns { title, sections: [{heading, points|table|text}] }.
const L = (lang, ar, en) => lang === 'ar' ? ar : en;
const S = (heading, body) => ({ heading, ...body });

function nameGenerator(inp, lang) {
  const kw = (inp.keywords || '').split(/[,\s]+/).filter(Boolean);
  const style = inp.style || 'modern';
  const suffixes = { modern: ['ly', 'io', 'hub', 'lab', 'go'], classic: ['group', 'corp', 'co', 'house', 'partners'], arabic: ['كو', 'هب', 'لاب', 'جروب', 'برو'] };
  const pool = suffixes[style] || suffixes.modern;
  const names = [];
  for (const k of kw.slice(0, 6)) for (const s of pool.slice(0, 3)) names.push((k[0].toUpperCase() + k.slice(1)) + (style === 'arabic' ? ' ' + s : s));
  if (!names.length) names.push(L(lang, 'اسم جديد', 'NewBrand'), L(lang, 'مشروعك برو', 'YourProject Pro'));
  return { title: L(lang, 'أسماء مقترحة للمشروع', 'Suggested Business Names'), sections: [
    S(L(lang, 'الأسماء', 'Names'), { points: names.slice(0, 15) }),
    S(L(lang, 'نصائح اختيار الاسم', 'Naming tips'), { points: [
      L(lang, 'تأكد من توفر الدومين وحسابات السوشيال قبل الحسم', 'Check domain and social handle availability before deciding'),
      L(lang, 'اختر اسمًا سهل النطق والكتابة في سوقك المستهدف', 'Pick a name easy to say and spell in your target market'),
      L(lang, 'تأكد أن الاسم غير مسجل كعلامة تجارية في بلدك', 'Make sure the name is not a registered trademark in your country'),
    ]}),
  ]};
}

function brandIdentity(inp, lang) {
  return { title: L(lang, 'هوية العلامة التجارية', 'Brand Identity Plan'), sections: [
    S(L(lang, 'الرسالة', 'Mission'), { text: L(lang, `نساعد ${inp.audience || 'عملاءنا'} على ${inp.value || 'تحقيق أهدافهم'} عبر ${inp.product || 'حلول عملية'}.`, `We help ${inp.audience || 'our customers'} achieve ${inp.value || 'their goals'} through ${inp.product || 'practical solutions'}.`) }),
    S(L(lang, 'القيم', 'Values'), { points: (inp.values || L(lang, 'الجودة، الشفافية، سرعة التنفيذ', 'Quality, transparency, fast delivery')).split(/[,،]/).map(s => s.trim()).filter(Boolean) }),
    S(L(lang, 'نبرة التواصل', 'Tone of voice'), { points: [ L(lang, 'واضحة وبسيطة', 'Clear and simple'), L(lang, 'واثقة بدون مبالغة', 'Confident without exaggeration'), L(lang, 'قريبة من لغة الجمهور', 'Close to the audience\'s language') ] }),
    S(L(lang, 'الألوان المقترحة', 'Suggested colors'), { points: [ L(lang, 'لون أساسي يعكس الثقة (أزرق/أخضر داكن)', 'Primary trust color (deep blue/green)'), L(lang, 'لون ثانوي للطاقة (ذهبي/برتقالي)', 'Secondary energy color (gold/orange)'), L(lang, 'محايد للخلفيات (رمادي فاتح)', 'Neutral background (light gray)') ] }),
  ]};
}

function logoConcepts(inp, lang) {
  return { title: L(lang, 'أفكار الشعار', 'Logo Concepts'), sections: [
    S(L(lang, 'اتجاهات التصميم', 'Design directions'), { points: [
      L(lang, `شعار نصي (Wordmark) باسم ${inp.name || 'المشروع'} بخط هندسي واضح`, `Wordmark of ${inp.name || 'the business'} in a clean geometric typeface`),
      L(lang, 'أيقونة مجردة مستوحاة من مجال العمل مع الاسم', 'Abstract mark inspired by the industry, paired with the name'),
      L(lang, 'حرف أولي (Monogram) قابل للاستخدام كأيقونة تطبيق', 'Initial-letter monogram usable as an app icon'),
    ]}),
    S(L(lang, 'ملاحظة', 'Note'), { text: L(lang, 'هذه مفاهيم تصميمية وليست ملفات شعار نهائية. سلّمها لمصمم أو أداة تصميم لتنفيذها.', 'These are design concepts, not final logo files. Hand them to a designer or design tool for execution.') }),
  ]};
}

function businessPlan(inp, lang) {
  const idea = inp.idea || inp.title || L(lang, 'المشروع', 'the business');
  return { title: L(lang, `خطة عمل: ${idea}`, `Business Plan: ${idea}`), sections: [
    S(L(lang, 'الملخص التنفيذي', 'Executive summary'), { text: L(lang, `${idea}: مشروع يستهدف ${inp.audience || 'شريحة عملاء محددة'} في ${inp.market || 'السوق المستهدف'}، ويقدم ${inp.value || 'قيمة مميزة'} عبر ${inp.channel || 'قنوات رقمية'}.`, `${idea}: a venture targeting ${inp.audience || 'a defined customer segment'} in ${inp.market || 'the target market'}, offering ${inp.value || 'a differentiated value'} through ${inp.channel || 'digital channels'}.`) }),
    S(L(lang, 'المشكلة والحل', 'Problem & solution'), { points: [ L(lang, `المشكلة: ${inp.problem || 'يحتاج العملاء حلاً أسهل وأرخص من المتاح حاليًا'}`, `Problem: ${inp.problem || 'customers need an easier, cheaper solution than what exists'}`), L(lang, `الحل: ${inp.solution || idea}`, `Solution: ${inp.solution || idea}`) ] }),
    S(L(lang, 'نموذج الإيرادات', 'Revenue model'), { points: [ L(lang, `التسعير: ${inp.pricing || 'اشتراك شهري أو بيع مباشر'}`, `Pricing: ${inp.pricing || 'monthly subscription or direct sales'}`), L(lang, `مصادر دخل إضافية: ${inp.revenue_extra || 'خدمات مميزة، شراكات، إعلانات'}`, `Extra revenue: ${inp.revenue_extra || 'premium services, partnerships, ads'}`) ] }),
    S(L(lang, 'خطة التسويق المبدئية', 'Initial marketing plan'), { points: [ L(lang, 'محتوى تعليمي قصير على المنصة التي يتواجد فيها الجمهور', 'Short educational content on the platform where the audience lives'), L(lang, 'إثبات اجتماعي: آراء أول 10 عملاء', 'Social proof: first 10 customer testimonials'), L(lang, 'إعلانات مدفوعة صغيرة لاختبار الرسائل', 'Small paid ads to test messaging') ] }),
    S(L(lang, 'خطوات أول 90 يوم', 'First 90 days'), { points: [ L(lang, 'الأسابيع 1-2: بناء عرض أولي (MVP) واختباره مع 5 عملاء', 'Weeks 1-2: build an MVP and test with 5 customers'), L(lang, 'الأسابيع 3-6: إطلاق تجريبي وجمع الملاحظات', 'Weeks 3-6: soft launch and collect feedback'), L(lang, 'الأسابيع 7-12: تحسين العرض وبدء التسويق المنتظم', 'Weeks 7-12: refine the offer and start steady marketing') ] }),
    S(L(lang, 'إخلاء مسؤولية', 'Disclaimer'), { text: L(lang, 'هذه الخطة نموذج استرشادي مبني على المدخلات وليست ضمانًا للنجاح أو الربح.', 'This plan is a guidance model built from your inputs, not a guarantee of success or profit.') }),
  ]};
}

function marketResearch(inp, lang) {
  return { title: L(lang, 'مساعد أبحاث السوق', 'Market Research Assistant'), sections: [
    S(L(lang, 'أسئلة بحث مقترحة', 'Suggested research questions'), { points: [
      L(lang, `ما حجم سوق ${inp.industry || 'المجال'} في ${inp.country || 'بلدك'}؟`, `How large is the ${inp.industry || 'industry'} market in ${inp.country || 'your country'}?`),
      L(lang, 'من أكبر 3 منافسين وما أسعارهم؟', 'Who are the top 3 competitors and what do they charge?'),
      L(lang, 'ما أكثر شكوى متكررة من حلول السوق الحالية؟', 'What is the most common complaint about current market solutions?'),
    ]}),
    S(L(lang, 'مصادر مجانية للبدء', 'Free sources to start'), { points: [
      'Google Trends - ' + L(lang, 'اتجاهات البحث', 'search trends'),
      'Statista / DataReportal - ' + L(lang, 'إحصاءات عامة', 'general statistics'),
      L(lang, 'تقارير الجهات الحكومية والغرف التجارية المحلية', 'Government and chamber of commerce reports'),
    ]}),
    S(L(lang, 'ملاحظة منهجية', 'Methodology note'), { text: L(lang, 'دوّن تاريخ كل معلومة ومصدرها. لا تعتبر أي رقم موثوقًا بدون مصدر موثّق.', 'Record the date and source of every data point. Do not treat any figure as reliable without a cited source.') }),
  ]};
}

function competitorAnalyzer(inp, lang) {
  const comps = (inp.competitors || '').split(/[,،\n]/).map(s => s.trim()).filter(Boolean);
  const rows = comps.map(c => [c, L(lang, 'حدد سعره من موقعه', 'Check their site pricing'), L(lang, 'قارن المميزات', 'Compare features'), L(lang, 'اقرأ المراجعات', 'Read reviews')]);
  return { title: L(lang, 'تحليل المنافسين', 'Competitor Analysis'), sections: [
    S(L(lang, 'جدول المقارنة', 'Comparison table'), { table: { headers: [L(lang, 'المنافس', 'Competitor'), L(lang, 'السعر', 'Price'), L(lang, 'المميزات', 'Features'), L(lang, 'نقاط الضعف', 'Weaknesses')], rows } }),
    S(L(lang, 'أين تتفوق أنت', 'Where you win'), { points: [ L(lang, `ميزتك التنافسية: ${inp.advantage || 'حدد شيئًا واحدًا يصعب تقليده'}`, `Your edge: ${inp.advantage || 'pick one thing that is hard to copy'}`), L(lang, 'خدمة أسرع أو أقرب للعميل المحلي', 'Faster or more local service') ] }),
  ]};
}

function swot(inp, lang) {
  const b = inp.idea || L(lang, 'مشروعك', 'your business');
  return { title: L(lang, `تحليل SWOT: ${b}`, `SWOT: ${b}`), sections: [
    S(L(lang, 'نقاط القوة', 'Strengths'), { points: (inp.strengths || L(lang, 'تكلفة منخفضة, مرونة في التنفيذ, قرب من العميل', 'low cost, execution flexibility, customer closeness')).split(/[,،]/).map(s=>s.trim()) }),
    S(L(lang, 'نقاط الضعف', 'Weaknesses'), { points: (inp.weaknesses || L(lang, 'علامة غير معروفة, موارد محدودة', 'unknown brand, limited resources')).split(/[,،]/).map(s=>s.trim()) }),
    S(L(lang, 'الفرص', 'Opportunities'), { points: (inp.opportunities || L(lang, 'نمو الطلب على الحلول الرقمية, ضعف المنافسة المحلية', 'growing demand for digital solutions, weak local competition')).split(/[,،]/).map(s=>s.trim()) }),
    S(L(lang, 'التهديدات', 'Threats'), { points: (inp.threats || L(lang, 'دخول منافسين كبار, تغير الأسعار أو القوانين', 'large competitors entering, price or regulation changes')).split(/[,،]/).map(s=>s.trim()) }),
  ]};
}

function budgetCalculator(inp, lang) {
  const items = (inp.items || L(lang, 'تسويق, أدوات, مخزون, أخرى', 'marketing, tools, inventory, other')).split(/[,،]/).map(s => s.trim()).filter(Boolean);
  const total = Number(inp.total || 0);
  const weights = items.map((_, i) => (items.length - i));
  const wsum = weights.reduce((a, b) => a + b, 0);
  const rows = items.map((it, i) => [it, total ? (Math.round(total * weights[i] / wsum * 100) / 100) + ' ' + (inp.currency || 'USD') : '—', Math.round(weights[i] / wsum * 100) + '%']);
  return { title: L(lang, 'حاسبة الميزانية', 'Budget Calculator'), sections: [
    S(L(lang, 'توزيع مقترح للميزانية', 'Suggested allocation'), { table: { headers: [L(lang, 'البند', 'Item'), L(lang, 'المبلغ', 'Amount'), L(lang, 'النسبة', 'Share')], rows } }),
    S(L(lang, 'الافتراضات', 'Assumptions'), { text: L(lang, 'التوزيع مقترح تلقائي حسب ترتيب البنود بالأولوية. عدّل النسب حسب واقعك، وهذه ليست نصيحة مالية.', 'Allocation is auto-suggested by your item priority order. Adjust to your reality; this is not financial advice.') }),
  ]};
}

function profitLoss(inp, lang) {
  const revenue = Number(inp.revenue || 0), cogs = Number(inp.cogs || 0), opex = Number(inp.opex || 0);
  const gross = revenue - cogs, net = gross - opex;
  const gm = revenue ? Math.round(gross / revenue * 1000) / 10 : 0, nm = revenue ? Math.round(net / revenue * 1000) / 10 : 0;
  const cur = inp.currency || 'USD';
  return { title: L(lang, 'حاسبة الأرباح والخسائر', 'Profit & Loss Calculator'), sections: [
    S(L(lang, 'النتائج', 'Results'), { table: { headers: [L(lang, 'البند', 'Line'), L(lang, 'القيمة', 'Value')], rows: [
      [L(lang, 'الإيرادات', 'Revenue'), `${revenue} ${cur}`], [L(lang, 'تكلفة البضاعة', 'COGS'), `${cogs} ${cur}`],
      [L(lang, 'مجمل الربح', 'Gross profit'), `${gross} ${cur} (${gm}%)`], [L(lang, 'المصاريف التشغيلية', 'Operating expenses'), `${opex} ${cur}`],
      [L(lang, 'صافي الربح', 'Net profit'), `${net} ${cur} (${nm}%)`],
    ]}}),
    S(L(lang, 'الافتراضات', 'Assumptions'), { text: L(lang, `إيرادات ${revenue} ${cur}، تكلفة ${cogs}، مصاريف ${opex}. الحساب حسابي مباشر من مدخلاتك ولا يتنبأ بالمستقبل ولا يضمن الربحية.`, `Assumes revenue ${revenue} ${cur}, COGS ${cogs}, opex ${opex}. This is arithmetic on your inputs, not a forecast, and never a profitability guarantee.`) }),
  ]};
}

function pricingStrategy(inp, lang) {
  const cost = Number(inp.cost || 0);
  return { title: L(lang, 'استراتيجية التسعير', 'Pricing Strategy'), sections: [
    S(L(lang, 'نماذج مقترحة', 'Suggested models'), { table: { headers: [L(lang, 'النموذج', 'Model'), L(lang, 'السعر الاسترشادي', 'Indicative price'), L(lang, 'متى يناسب', 'Best when')], rows: [
      [L(lang, 'تكلفة + هامش 30%', 'Cost + 30% margin'), cost ? Math.round(cost * 1.3 * 100) / 100 : '—', L(lang, 'منتجات ملموسة', 'physical products')],
      [L(lang, 'تكلفة + هامش 60%', 'Cost + 60% margin'), cost ? Math.round(cost * 1.6 * 100) / 100 : '—', L(lang, 'خدمات متخصصة', 'specialized services')],
      [L(lang, 'تسعير بالقيمة', 'Value-based'), L(lang, 'حسب قيمة النتيجة للعميل', 'based on outcome value'), L(lang, 'حلول توفر وقتًا أو مالًا واضحًا', 'clear time/money savings')],
    ]}}),
    S(L(lang, 'اختبارات', 'Tests'), { points: [ L(lang, 'جرب سعرين على شريحتين صغيرتين وقارن التحويل', 'A/B test two prices on small segments'), L(lang, 'لا تنافس بالسعر الأقل؛ نافس بالوضوح والسرعة', 'Do not race to the bottom; compete on clarity and speed') ] }),
  ]};
}

function marketingPlan(inp, lang) {
  return { title: L(lang, 'خطة التسويق', 'Marketing Plan'), sections: [
    S(L(lang, 'الجمهور', 'Audience'), { text: L(lang, `الجمهور الأساسي: ${inp.audience || 'حدد شريحة واحدة أولاً'}.`, `Primary audience: ${inp.audience || 'define one segment first'}.`) }),
    S(L(lang, 'القنوات', 'Channels'), { points: [ L(lang, `القناة الرئيسية: ${inp.channel || 'المنصة التي يقضي فيها جمهورك وقتًا'}`, `Primary channel: ${inp.channel || 'where your audience spends time'}`), L(lang, 'قناة داعمة: البريد أو واتساب للمتابعة', 'Supporting channel: email or WhatsApp for follow-up') ] }),
    S(L(lang, 'خطة 4 أسابيع', '4-week plan'), { points: [
      L(lang, 'الأسبوع 1: 3 منشورات تعريفية بالمشكلة والحل', 'Week 1: 3 posts introducing problem and solution'),
      L(lang, 'الأسبوع 2: محتوى إثبات (نتائج/تجارب عملاء)', 'Week 2: proof content (results/testimonials)'),
      L(lang, 'الأسبوع 3: عرض تجريبي أو خصم إطلاق', 'Week 3: trial offer or launch discount'),
      L(lang, 'الأسبوع 4: قياس النتائج ومضاعفة ما نجح', 'Week 4: measure and double down on what worked'),
    ]}),
  ]};
}

function adCopy(inp, lang) {
  const p = inp.product || L(lang, 'منتجك', 'your product');
  return { title: L(lang, 'نصوص إعلانية', 'Ad Copy'), sections: [
    S(L(lang, 'نسخة 1 - المشكلة', 'Version 1 - Problem'), { text: L(lang, `تعبت من ${inp.pain || 'المشكلة'}؟ ${p} يحلها في ${inp.time || 'وقت قصير'}. جربه الآن.`, `Tired of ${inp.pain || 'the problem'}? ${p} solves it in ${inp.time || 'no time'}. Try it now.`) }),
    S(L(lang, 'نسخة 2 - الفائدة', 'Version 2 - Benefit'), { text: L(lang, `${p}: ${inp.benefit || 'نتيجة واضحة بدون تعقيد'}. ابدأ اليوم.`, `${p}: ${inp.benefit || 'a clear result without complexity'}. Start today.`) }),
    S(L(lang, 'نسخة 3 - إثبات', 'Version 3 - Proof'), { text: L(lang, `انضم لمن جرّب ${p} و${inp.proof || 'حقق نتيجة'}. احجز مكانك.`, `Join those who tried ${p} and ${inp.proof || 'got results'}. Book your spot.`) }),
    S(L(lang, 'ملاحظة', 'Note'), { text: L(lang, 'اختبر النسخ الثلاث بميزانية صغيرة واعتمد الأعلى تحويلاً. تجنب وعودًا لا يمكن إثباتها.', 'Test all three with a small budget and scale the winner. Avoid claims you cannot prove.') }),
  ]};
}

function socialContent(inp, lang) {
  const t = inp.topic || L(lang, 'مجالك', 'your field');
  const ideas = [
    L(lang, `3 أخطاء شائعة في ${t} وكيف تتجنبها`, `3 common ${t} mistakes and how to avoid them`),
    L(lang, `قبل/بعد: قصة عميل مع ${t}`, `Before/after: a customer story in ${t}`),
    L(lang, `أداة أو حيلة واحدة توفر وقتك في ${t}`, `One tool or trick that saves time in ${t}`),
    L(lang, `سؤال وجواب: أكثر سؤال يصلك عن ${t}`, `Q&A: the question you get most about ${t}`),
    L(lang, `رأي صريح: معتقد خاطئ منتشر في ${t}`, `Hot take: a common myth in ${t}`),
  ];
  return { title: L(lang, 'أفكار محتوى سوشيال ميديا', 'Social Media Content Ideas'), sections: [
    S(L(lang, 'أفكار منشورات', 'Post ideas'), { points: ideas }),
    S(L(lang, 'أفضل وقت للنشر', 'Best posting time'), { text: L(lang, 'ابدأ بالنشر وقت ذروة جمهورك (غالبًا 1 ظهرًا و8 مساءً) ثم راقب التفاعل وعدّل.', 'Start at your audience peak (often 1 PM and 8 PM), then watch engagement and adjust.') }),
  ]};
}

module.exports = { nameGenerator, brandIdentity, logoConcepts, businessPlan, marketResearch, competitorAnalyzer, swot, budgetCalculator, profitLoss, pricingStrategy, marketingPlan, adCopy, socialContent };
