// P7: Multi-agent intelligence - board of agents (CEO / CFO / CMO / COO + synthesis).
// Produces analyses and RECOMMENDATIONS only. Never claims to have executed actions.
// AI path: sequential coordinated calls, each role sees the shared brief and prior roles.
// Local path: structured per-role analysis from the user's own inputs, labeled honestly.
const L = (lang, ar, en) => lang === 'ar' ? ar : en;

const ROLES = [
  { code: 'ceo', ar: 'الرئيس التنفيذي (CEO)', en: 'Chief Executive Officer (CEO)',
    brief_ar: 'حدد الاستراتيجية والأولويات الثلاث الأهم للـ90 يومًا القادمة، والقرار الأكبر الذي يجب حسمه.',
    brief_en: 'Set the strategy, the three top priorities for the next 90 days, and the single biggest decision to make.' },
  { code: 'cfo', ar: 'المدير المالي (CFO)', en: 'Chief Financial Officer (CFO)',
    brief_ar: 'حلّل الوضع المالي: أين يذهب المال، كيف نرفع هامش الربح، وما مؤشرات الخطر المالية. لا تختلق أرقام سوق؛ استخدم أرقام المستخدم فقط وصرّح بالافتراضات.',
    brief_en: 'Analyze the finances: where money goes, how to raise margin, and financial red flags. Never invent market figures; use only the user numbers and state assumptions.' },
  { code: 'cmo', ar: 'مدير التسويق (CMO)', en: 'Chief Marketing Officer (CMO)',
    brief_ar: 'ضع خطة تسويق عملية: الجمهور، الرسالة، القنوات، وأول 5 خطوات تنفيذية بأقل تكلفة.',
    brief_en: 'Build a practical marketing plan: audience, message, channels, and the first 5 cheapest executable steps.' },
  { code: 'coo', ar: 'مدير العمليات (COO)', en: 'Chief Operating Officer (COO)',
    brief_ar: 'نظّم العمليات: خطوات التشغيل اليومية، الأدوات، ما يجب أتمتته أو الاستغناء عنه، وأكبر اختناق تشغيلي.',
    brief_en: 'Organize operations: daily workflow, tools, what to automate or drop, and the biggest operational bottleneck.' },
];

function boardBrief(inp, lang) {
  return L(lang,
    `النشاط: ${inp.business || 'غير محدد'}\nالمرحلة: ${inp.stage || 'غير محددة'}\nأكبر تحدٍ: ${inp.challenge || 'غير محدد'}\nالسوق: ${inp.market || 'غير محدد'}\nمعلومات إضافية: ${inp.notes || 'لا يوجد'}`,
    `Business: ${inp.business || 'unspecified'}\nStage: ${inp.stage || 'unspecified'}\nBiggest challenge: ${inp.challenge || 'unspecified'}\nMarket: ${inp.market || 'unspecified'}\nExtra info: ${inp.notes || 'none'}`);
}

function roleSystem(role, lang) {
  const name = L(lang, role.ar, role.en);
  const brief = L(lang, role.brief_ar, role.brief_en);
  return L(lang,
    `أنت ${name} في مجلس إدارة افتراضي داخل منصة AUTO BUSINESS AI. ${brief} أجب بالعربية في 5-8 نقاط عملية قصيرة وقابلة للتنفيذ. هذه توصيات استشارية فقط — لا تدّعِ تنفيذ أي إجراء، ولا تعد بأرباح، ولا تختلق أرقامًا. نسّق مع زملائك في المجلس عندما ترى ملخصاتهم.`,
    `You are the ${name} on a virtual board inside AUTO BUSINESS AI. ${brief} Answer in English in 5-8 short, actionable bullets. These are advisory recommendations only - never claim you executed anything, never promise profits, never invent figures. Coordinate with your fellow board members when you see their summaries.`);
}

function synthesisSystem(lang) {
  return L(lang,
    'أنت أمين سر مجلس الإدارة. لخّص توصيات الأعضاء الأربعة في: (1) القرار الموحّد للمجلس، (2) أول 3 خطوات هذا الأسبوع، (3) أهم خطر وكيف نتجنبه. بالعربية، مختصر وعملي. لا تدّعِ تنفيذ أي إجراء.',
    'You are the board secretary. Synthesize the four members recommendations into: (1) the board unified decision, (2) the first 3 steps this week, (3) the top risk and how to avoid it. In English, concise and practical. Never claim any action was executed.');
}

// Local fallback: structured per-role analysis built from the user's own inputs.
function localBoard(inp, lang) {
  const biz = inp.business || L(lang, 'نشاطك', 'your business');
  const challenge = inp.challenge || L(lang, 'التحدي الحالي', 'the current challenge');
  const mkts = inp.market || L(lang, 'سوقك', 'your market');
  const budgetNote = inp.notes && /\d/.test(inp.notes)
    ? L(lang, `حسب الأرقام التي ذكرتها (${inp.notes})`, `Based on the figures you gave (${inp.notes})`)
    : L(lang, 'لم تُذكر أرقام — أدخل أرقامك الفعلية لتحليل أدق', 'No figures given - enter your actual numbers for a sharper analysis');
  return [
    { heading: L(lang, 'الرئيس التنفيذي (CEO)', 'Chief Executive Officer (CEO)'), points: [
      L(lang, `الأولوية الأولى: حل "${challenge}" لأنه عنق الزجاجة الحالي لـ${biz}`, `Top priority: solving "${challenge}" - it is the current bottleneck for ${biz}`),
      L(lang, 'حدد هدفًا واحدًا قابلًا للقياس للـ90 يومًا القادمة (عدد عملاء أو مبيعات شهرية)', 'Set one measurable 90-day goal (customer count or monthly sales)'),
      L(lang, 'قرار يجب حسمه هذا الأسبوع: ما الذي ستتوقف عنه لتركز على الأولوية الأولى', 'Decision to make this week: what you will STOP doing to focus on priority one'),
    ]},
    { heading: L(lang, 'المدير المالي (CFO)', 'Chief Financial Officer (CFO)'), points: [
      budgetNote,
      L(lang, 'سجّل كل إيراد ومصروف في صفحة المالية هنا أولًا بأول — القرار المالي بدون بيانات تخمين', 'Log every revenue and expense in the Finance page here - financial decisions without data are guesses'),
      L(lang, 'احسب هامش الربح لكل عملية بيع، وركّز على رفعه قبل زيادة الإنفاق التسويقي', 'Compute profit margin per sale; raise it before raising marketing spend'),
      L(lang, 'قاعدة أمان: احتفظ بمصاريف 3 أشهر تشغيلية قبل أي التزام جديد', 'Safety rule: keep 3 months of operating expenses before any new commitment'),
    ]},
    { heading: L(lang, 'مدير التسويق (CMO)', 'Chief Marketing Officer (CMO)'), points: [
      L(lang, `ركّز على قناة واحدة يتواجد فيها جمهور ${mkts} بدل التشتت على كل المنصات`, `Focus on the one channel where your ${mkts} audience actually is, instead of every platform`),
      L(lang, 'رسالتك: المشكلة التي تحلها + نتيجة ملموسة، في جملة واحدة', 'Your message: the problem you solve + a tangible result, in one sentence'),
      L(lang, 'أول 5 خطوات: عرض تجريبي مجاني، محتوى يحل مشكلة صغيرة، طلب إحالات، شهادات عملاء، متابعة المهتمين', 'First 5 steps: free sample/trial, content solving a small problem, ask for referrals, collect testimonials, follow up with leads'),
    ]},
    { heading: L(lang, 'مدير العمليات (COO)', 'Chief Operating Officer (COO)'), points: [
      L(lang, 'اكتب خطوات تسليم خدمتك/منتجك من الطلب حتى التسليم، وحدد أبطأ خطوة', 'Write your delivery steps from order to fulfillment and find the slowest one'),
      L(lang, 'أتمت أو جهّز قوالب لكل ما يتكرر أكثر من مرتين أسبوعيًا (ردود، عروض، فواتير)', 'Automate or template anything repeating more than twice a week (replies, proposals, invoices)'),
      L(lang, 'استخدم المهام في المنصة لتقسيم خطة الأسبوع إلى خطوات يومية', 'Use the platform tasks to break this week plan into daily steps'),
    ]},
  ];
}

// Orchestration: sequential coordinated calls. chatFn(messages, maxTokens) -> string|null, or null when AI disabled.
// A role whose AI call failed gets local content with an honest per-section local marker (mixed mode only).
async function runBoard(input, lang, chatFn) {
  const brief = boardBrief(input, lang);
  const localSecs = localBoard(input, lang);
  const sections = [];
  const summaries = [];
  let anyAi = false;
  for (let i = 0; i < ROLES.length; i++) {
    const role = ROLES[i];
    const name = L(lang, role.ar, role.en);
    let text = null;
    if (chatFn) {
      try {
        const userMsg = brief + (summaries.length ? L(lang, '\n\nملخصات زملائك في المجلس:\n', '\n\nYour fellow board members summaries:\n') + summaries.join('\n') : '');
        text = await chatFn([{ role: 'system', content: roleSystem(role, lang) }, { role: 'user', content: userMsg }], 700);
      } catch (e) { text = null; }
    }
    if (text) {
      anyAi = true;
      sections.push({ heading: name, text });
      summaries.push(`${name}: ${text.slice(0, 400)}`);
    } else {
      const suffix = chatFn ? L(lang, ' — محرك محلي', ' (local engine)') : '';
      sections.push({ heading: name + suffix, points: localSecs[i].points });
    }
  }
  let syn = null;
  if (anyAi && chatFn) {
    try {
      syn = await chatFn([{ role: 'system', content: synthesisSystem(lang) }, { role: 'user', content: brief + '\n\n' + summaries.join('\n\n') }], 900);
    } catch (e) { syn = null; }
  }
  const synHeading = L(lang, 'قرار المجلس والخطوات التالية', 'Board decision & next steps');
  if (syn) {
    sections.push({ heading: synHeading, text: syn });
  } else {
    const suffix = anyAi ? L(lang, ' — محرك محلي', ' (local engine)') : '';
    sections.push({ heading: synHeading + suffix, points: [
      L(lang, `القرار: ركّز كل الجهد على "${input.challenge || 'التحدي الأساسي'}" قبل أي توسع`, `Decision: focus all effort on "${input.challenge || 'the core challenge'}" before expanding`),
      L(lang, 'خطوات هذا الأسبوع: 1) سجّل وضعك المالي 2) اكتب رسالتك التسويقية 3) حدد أبطأ خطوة تشغيلية', 'This week: 1) log your finances 2) write your marketing message 3) find your slowest operational step'),
      L(lang, 'أهم خطر: التشتت — قناة واحدة وهدف واحد حتى يثبت النجاح', 'Top risk: distraction - one channel and one goal until proven'),
    ]});
  }
  return { sections, engine: anyAi ? 'ai' : 'local' };
}

module.exports = { ROLES, boardBrief, roleSystem, synthesisSystem, localBoard, runBoard };
