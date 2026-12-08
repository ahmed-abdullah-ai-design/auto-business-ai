// EDARA | إدارة — Business Copilot engine.
// Deterministic financial model (all arithmetic happens here, never in the prompt)
// + the 12 study sections. Qualitative sections use AI when a provider is configured
// and fall back to an honest framework that asks for the founder's own facts instead
// of inventing market data.

const MONTHS_AR = ['الشهر 1', 'الشهر 2', 'الشهر 3', 'الشهر 4', 'الشهر 5', 'الشهر 6', 'الشهر 7', 'الشهر 8', 'الشهر 9', 'الشهر 10', 'الشهر 11', 'الشهر 12'];
const MONTHS_EN = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12'];

function num(v, d) {
  if (v === null || v === undefined || v === '') return d === undefined ? 0 : d;
  const x = Number(String(v).replace(/[,\s]/g, ''));
  return Number.isFinite(x) ? x : (d === undefined ? 0 : d);
}
function round(v, p) { const f = Math.pow(10, p === undefined ? 0 : p); return Math.round(v * f) / f; }
function sum(arr) { return arr.reduce((a, b) => a + num(b), 0); }
// LRM prefix keeps a negative sign on the correct side inside RTL table cells
function fmt(v) { const s = round(num(v), 0).toLocaleString('en'); return (s.charAt(0) === '-' ? '\u200E' : '') + s; }
function pct(v) { return round(num(v), 1).toLocaleString('en') + '%'; }

// ---------- input normalisation ----------
function normalizeInput(raw) {
  const i = raw || {};
  const items = (Array.isArray(i.startupItems) ? i.startupItems : [])
    .map((it) => ({ label: String((it && it.label) || '').slice(0, 80), amount: Math.max(0, num(it && it.amount)) }))
    .filter((it) => it.label || it.amount > 0);
  // accept both shapes: flat {rent,salaries,...} from the form, nested {fixed:{...}} from a stored study
  const fsrc = (i.fixed && typeof i.fixed === 'object') ? i.fixed : {};
  const pick = (k) => (i[k] !== undefined && i[k] !== null && i[k] !== '' ? i[k] : fsrc[k]);
  const fixed = {
    rent: Math.max(0, num(pick('rent'))),
    salaries: Math.max(0, num(pick('salaries'))),
    marketing: Math.max(0, num(pick('marketing'))),
    other: Math.max(0, num(pick('other'))),
  };
  const price = Math.max(0, num(i.price));
  let varCost = Math.max(0, num(i.varCost));
  if (!varCost && num(i.varCostPct) > 0 && price > 0) varCost = round(price * Math.min(100, num(i.varCostPct)) / 100, 2);
  return {
    idea: String(i.idea || '').slice(0, 1200).trim(),
    audience: String(i.audience || '').slice(0, 300).trim(),
    city: String(i.city || '').slice(0, 120).trim(),
    market: String(i.market || '').slice(0, 160).trim(),
    currency: String(i.currency || 'EGP').slice(0, 8),
    channel: String(i.channel || '').slice(0, 160).trim(),
    owner: String(i.owner || '').slice(0, 120).trim(),
    capital: Math.max(0, num(i.capital)),
    reserve: Math.max(0, num(i.reserve)),
    startupItems: items,
    price,
    varCost,
    units: Math.max(0, num(i.units)),
    growth: Math.min(100, Math.max(-90, num(i.growth))),
    fixed,
    unitLabel: String(i.unitLabel || '').slice(0, 40).trim(),
  };
}

// ---------- the financial model ----------
function computeModel(input) {
  const i = input;
  const unit = i.unitLabel || '';
  const fixedTotal = sum([i.fixed.rent, i.fixed.salaries, i.fixed.marketing, i.fixed.other]);
  const startupTotal = sum(i.startupItems.map((x) => x.amount));
  const margin = i.price - i.varCost;
  const marginPct = i.price > 0 ? (margin / i.price) * 100 : 0;
  const growth = i.growth / 100;

  const monthly = [];
  let cumNet = 0;
  for (let m = 1; m <= 12; m++) {
    const units = Math.max(0, Math.round(i.units * Math.pow(1 + growth, m - 1)));
    const revenue = units * i.price;
    const variable = units * i.varCost;
    const gross = revenue - variable;
    const net = gross - fixedTotal;
    cumNet += net;
    monthly.push({ m, units, revenue: round(revenue, 2), variable: round(variable, 2), gross: round(gross, 2), fixed: round(fixedTotal, 2), net: round(net, 2), cumNet: round(cumNet, 2) });
  }

  // cash: month 0 pays the one-off setup costs out of the capital, then each month adds its net result
  const openingCash = round(i.capital - startupTotal, 2);
  const cash = [];
  let running = openingCash;
  let firstNegativeMonth = null;
  let lowest = openingCash;
  for (const r of monthly) {
    running = round(running + r.net, 2);
    if (running < 0 && firstNegativeMonth === null) firstNegativeMonth = r.m;
    if (running < lowest) lowest = running;
    cash.push({ m: r.m, in: r.revenue, out: round(r.variable + r.fixed, 2), net: r.net, closing: running });
  }

  const beUnits = margin > 0 ? Math.ceil(fixedTotal / margin) : null;
  const beRevenue = beUnits !== null ? round(beUnits * i.price, 2) : null;
  const beMonth = monthly.find((r) => r.net >= 0) ? monthly.find((r) => r.net >= 0).m : null;
  const payback = monthly.find((r) => r.cumNet >= startupTotal && startupTotal > 0) ? monthly.find((r) => r.cumNet >= startupTotal && startupTotal > 0).m : null;

  const year1 = {
    revenue: round(sum(monthly.map((r) => r.revenue)), 2),
    variable: round(sum(monthly.map((r) => r.variable)), 2),
    fixed: round(fixedTotal * 12, 2),
    net: round(sum(monthly.map((r) => r.net)), 2),
  };
  year1.costs = round(year1.variable + year1.fixed, 2);
  year1.netPct = year1.revenue > 0 ? round((year1.net / year1.revenue) * 100, 1) : 0;
  const breakEvenGap = beUnits !== null && i.units > 0 ? round(((beUnits - i.units) / i.units) * 100, 0) : null;

  function scenario(dp, du, df) {
    let net = 0;
    for (let m = 1; m <= 12; m++) {
      const units = Math.max(0, Math.round(i.units * Math.pow(1 + growth, m - 1) * (1 + du)));
      net += units * (i.price * (1 + dp) - i.varCost) - fixedTotal * (1 + df);
    }
    return round(net, 2);
  }
  const sensitivity = [
    { key: 'base', ar: 'السيناريو الأساسي', en: 'Base case', net: year1.net },
    { key: 'price-down', ar: 'سعر أقل 10%', en: 'Price -10%', net: scenario(-0.1, 0, 0) },
    { key: 'price-up', ar: 'سعر أعلى 10%', en: 'Price +10%', net: scenario(0.1, 0, 0) },
    { key: 'vol-down', ar: 'مبيعات أقل 20%', en: 'Volume -20%', net: scenario(0, -0.2, 0) },
    { key: 'vol-up', ar: 'مبيعات أعلى 20%', en: 'Volume +20%', net: scenario(0, 0.2, 0) },
    { key: 'fixed-up', ar: 'تكاليف ثابتة أعلى 10%', en: 'Fixed costs +10%', net: scenario(0, 0, 0.1) },
  ];

  const warnings = [];
  if (i.price <= 0) warnings.push({ ar: 'السعر غير محدد: أدخل متوسط سعر البيع لحساب أي شيء.', en: 'Price is not set: enter the average sale price.' });
  if (i.price > 0 && margin <= 0) warnings.push({ ar: 'تكلفة الوحدة أكبر من أو تساوي سعر البيع: كل عملية بيع تخسر. عدّل السعر أو التكلفة.', en: 'Unit cost is at or above the sale price: every sale loses money. Fix the price or the cost.' });
  if (i.capital > 0 && startupTotal > i.capital) warnings.push({ ar: 'التكاليف التأسيسية (' + fmt(startupTotal) + ') أكبر من رأس المال (' + fmt(i.capital) + '): الفرق يحتاج تمويلًا إضافيًا.', en: 'Setup costs (' + fmt(startupTotal) + ') exceed the capital (' + fmt(i.capital) + '): the gap needs extra funding.' });
  if (firstNegativeMonth !== null) warnings.push({ ar: 'الرصيد النقدي يصبح سالبًا في ' + (MONTHS_AR[firstNegativeMonth - 1] || '') + ' (أقل رصيد ' + fmt(lowest) + '): تحتاج تمويلًا أو تأخير بعض المصاريف.', en: 'Cash goes negative in month ' + firstNegativeMonth + ' (lowest ' + fmt(lowest) + '): you need funding or to delay some costs.' });
  if (beUnits !== null && i.units > 0 && beUnits > i.units) warnings.push({ ar: 'نقطة التعادل تحتاج ' + fmt(beUnits) + ' ' + (unit || 'عملية') + ' شهريًا وأنت تبدأ بـ ' + fmt(i.units) + ': خطة النمو هي المفتاح.', en: 'Break-even needs ' + fmt(beUnits) + ' units/month while you start at ' + fmt(i.units) + '.' });

  return {
    currency: i.currency,
    unit,
    fixedTotal: round(fixedTotal, 2),
    startupTotal: round(startupTotal, 2),
    margin: round(margin, 2),
    marginPct: round(marginPct, 1),
    monthly,
    cash,
    openingCash,
    firstNegativeMonth,
    lowestCash: round(lowest, 2),
    breakeven: { units: beUnits, revenue: beRevenue, month: beMonth, gapPct: breakEvenGap },
    paybackMonth: payback,
    year1,
    sensitivity,
    warnings,
    computed_at: new Date().toISOString(),
  };
}

// ---------- section texts ----------
function tableOfMonthly(m, input, lang) {
  const cur = input.currency;
  const headers = lang === 'en'
    ? ['Month', 'Units', 'Revenue', 'Variable cost', 'Gross profit', 'Fixed costs', 'Net profit', 'Cumulative']
    : ['الشهر', 'الوحدات', 'الإيراد', 'التكلفة المتغيرة', 'الربح الإجمالي', 'التكاليف الثابتة', 'صافي الربح', 'التراكمي'];
  const rows = m.monthly.map((r, idx) => [
    lang === 'en' ? MONTHS_EN[idx] : MONTHS_AR[idx],
    fmt(r.units), fmt(r.revenue) + ' ' + cur, fmt(r.variable), fmt(r.gross), fmt(r.fixed), fmt(r.net), fmt(r.cumNet),
  ]);
  return { headers, rows };
}

function modelSections(input, model, lang) {
  const ar = lang !== 'en';
  const cur = input.currency;
  const unit = input.unitLabel || (ar ? 'عملية بيع' : 'sale');
  const out = [];

  // 4 — startup and operating costs
  const costRows = [];
  input.startupItems.forEach((it) => costRows.push([ar ? 'تأسيسي' : 'One-off', it.label || '-', fmt(it.amount) + ' ' + cur]));
  costRows.push([ar ? 'شهري' : 'Monthly', ar ? 'إيجار / مساحة' : 'Rent / space', fmt(input.fixed.rent) + ' ' + cur]);
  costRows.push([ar ? 'شهري' : 'Monthly', ar ? 'رواتب / أجور' : 'Salaries', fmt(input.fixed.salaries) + ' ' + cur]);
  costRows.push([ar ? 'شهري' : 'Monthly', ar ? 'تسويق' : 'Marketing', fmt(input.fixed.marketing) + ' ' + cur]);
  costRows.push([ar ? 'شهري' : 'Monthly', ar ? 'مصاريف أخرى' : 'Other', fmt(input.fixed.other) + ' ' + cur]);
  costRows.push([ar ? 'الإجمالي' : 'Total', ar ? 'التكاليف التأسيسية (مرة واحدة)' : 'One-off setup total', fmt(model.startupTotal) + ' ' + cur]);
  costRows.push([ar ? 'الإجمالي' : 'Total', ar ? 'التكاليف الثابتة شهريًا' : 'Fixed cost per month', fmt(model.fixedTotal) + ' ' + cur]);
  costRows.push([ar ? 'الوحدة' : 'Unit', ar ? 'التكلفة المتغيرة للوحدة' : 'Variable cost per ' + unit, fmt(input.varCost) + ' ' + cur]);
  out.push({
    key: 'costs',
    heading: ar ? '4. التكاليف التأسيسية والتشغيلية' : '4. Setup and operating costs',
    text: ar
      ? 'كل الأرقام هنا من مدخلاتك مباشرة. التكاليف التأسيسية تُدفع مرة واحدة قبل الانطلاق، والتكاليف الثابتة تتكرر كل شهر سواء بعت أو لم تبع. التكلفة المتغيرة تتحرك مع كل ' + unit + ' تبيعه.'
      : 'Every figure here comes straight from your inputs. Setup costs are paid once before launch, fixed costs repeat every month whether you sell or not, and variable cost moves with each ' + unit + ' sold.',
    table: { headers: [ar ? 'النوع' : 'Type', ar ? 'البند' : 'Item', ar ? 'المبلغ' : 'Amount'], rows: costRows },
    source: 'model',
  });

  // 5 — 12 month revenue and profit
  out.push({
    key: 'revenue',
    heading: ar ? '5. توقع الإيرادات والأرباح لـ 12 شهرًا' : '5. 12-month revenue and profit forecast',
    text: ar
      ? 'المعادلة المستخدمة: عدد الوحدات × السعر = الإيراد، ثم نطرح التكلفة المتغيرة ثم التكاليف الثابتة. عدد الوحدات يبدأ من ' + fmt(input.units) + ' ' + unit + ' شهريًا وينمو ' + pct(input.growth) + ' كل شهر. الإجمالي المتوقع للسنة الأولى: إيراد ' + fmt(model.year1.revenue) + ' ' + cur + ' وصافي ربح ' + fmt(model.year1.net) + ' ' + cur + '.'
      : 'Formula: units × price = revenue, minus variable cost, minus fixed costs. Units start at ' + fmt(input.units) + ' per month and grow ' + pct(input.growth) + ' monthly. Year-one total: revenue ' + fmt(model.year1.revenue) + ' ' + cur + ' and net profit ' + fmt(model.year1.net) + ' ' + cur + '.',
    table: tableOfMonthly(model, input, lang),
    chart: 'revenue',
    source: 'model',
  });

  // 6 — cash flow
  const cashRows = model.cash.map((c, idx) => [
    lang === 'en' ? MONTHS_EN[idx] : MONTHS_AR[idx],
    fmt(c.in) + ' ' + cur, fmt(c.out) + ' ' + cur, fmt(c.net) + ' ' + cur, fmt(c.closing) + ' ' + cur,
  ]);
  out.push({
    key: 'cashflow',
    heading: ar ? '6. التدفقات النقدية' : '6. Cash flow',
    text: ar
      ? 'يبدأ الشهر صفر برصيد ' + fmt(model.openingCash) + ' ' + cur + ' (رأس المال ' + fmt(input.capital) + ' ناقص التكاليف التأسيسية ' + fmt(model.startupTotal) + '). نفترض تحصيل الكاش فور البيع؛ لو هتبيع بالأجل أو بالتقسيط، الرصيد هيقل عن الأرقام دي.'
      : 'Month zero opens with ' + fmt(model.openingCash) + ' ' + cur + ' (capital ' + fmt(input.capital) + ' minus setup costs ' + fmt(model.startupTotal) + '). We assume cash is collected at the moment of sale; credit sales would lower these balances.',
    table: {
      headers: [ar ? 'الشهر' : 'Month', ar ? 'داخل' : 'In', ar ? 'خارج' : 'Out', ar ? 'الصافي' : 'Net', ar ? 'الرصيد الختامي' : 'Closing balance'],
      rows: cashRows,
    },
    chart: 'cash',
    source: 'model',
  });

  // 7 — break-even
  const be = model.breakeven;
  const beText = be.units === null
    ? (ar ? 'لا يمكن حساب نقطة التعادل لأن هامش الربح لكل وحدة صفر أو سالب. راجع السعر والتكلفة المتغيرة أولًا.' : 'Break-even cannot be computed because the per-unit margin is zero or negative. Fix price and variable cost first.')
    : (ar
      ? 'هامش الربح لكل ' + unit + ' = ' + fmt(model.margin) + ' ' + cur + ' (' + pct(model.marginPct) + ' من السعر). نقطة التعادل الشهرية = التكاليف الثابتة ' + fmt(model.fixedTotal) + ' ÷ الهامش ' + fmt(model.margin) + ' = ' + fmt(be.units) + ' ' + unit + ' شهريًا، أي إيراد ' + fmt(be.revenue) + ' ' + cur + '. '
        + (be.month ? 'بخطة النمو الحالية تصل للتعادل في ' + (MONTHS_AR[be.month - 1] || '') + '. ' : 'بخطة النمو الحالية لا تصل للتعادل داخل 12 شهرًا. ')
        + (be.gapPct !== null && be.gapPct > 0 ? 'الفرق بين نقطة التعادل وبدايتك ' + fmt(be.gapPct) + '% زيادة في المبيعات.' : '')
      : 'Margin per ' + unit + ' = ' + fmt(model.margin) + ' ' + cur + ' (' + pct(model.marginPct) + ' of price). Monthly break-even = fixed costs ' + fmt(model.fixedTotal) + ' ÷ margin ' + fmt(model.margin) + ' = ' + fmt(be.units) + ' units per month, i.e. revenue of ' + fmt(be.revenue) + ' ' + cur + '. '
        + (be.month ? 'On the current growth plan you break even in month ' + be.month + '. ' : 'On the current growth plan you do not break even within 12 months. '));
  out.push({
    key: 'breakeven',
    heading: ar ? '7. نقطة التعادل' : '7. Break-even',
    text: beText,
    points: [
      ar ? 'تكاليف ثابتة شهريًا: ' + fmt(model.fixedTotal) + ' ' + cur : 'Fixed cost per month: ' + fmt(model.fixedTotal) + ' ' + cur,
      ar ? 'هامش المساهمة للوحدة: ' + fmt(model.margin) + ' ' + cur : 'Contribution margin per unit: ' + fmt(model.margin) + ' ' + cur,
      ar ? 'أقل عدد مبيعات للشهر اللي ما فيهوش خسارة: ' + (be.units === null ? '—' : fmt(be.units) + ' ' + unit) : 'Minimum monthly sales to avoid a loss: ' + (be.units === null ? '—' : fmt(be.units)),
      ar ? 'استرداد التكاليف التأسيسية من الأرباح: ' + (model.paybackMonth ? (MONTHS_AR[model.paybackMonth - 1] || '') : 'أكثر من 12 شهرًا') : 'Setup costs recovered from profits: ' + (model.paybackMonth ? 'month ' + model.paybackMonth : 'beyond 12 months'),
    ],
    source: 'model',
  });

  return out;
}

// qualitative sections: order, keys and headings
const QUAL_KEYS = ['idea', 'market', 'competitors', 'swot', 'marketing', 'operations', 'risks', 'plan90'];
const HEADINGS = {
  ar: {
    idea: '1. تحليل الفكرة',
    market: '2. تحليل السوق والعملاء',
    competitors: '3. دراسة المنافسين',
    swot: '8. تحليل SWOT',
    marketing: '9. خطة التسويق',
    operations: '10. خطة التشغيل',
    risks: '11. المخاطر والحلول',
    plan90: '12. خطة تنفيذ 90 يومًا',
  },
  en: {
    idea: '1. Idea analysis',
    market: '2. Market and customers',
    competitors: '3. Competitors',
    swot: '8. SWOT',
    marketing: '9. Marketing plan',
    operations: '10. Operations plan',
    risks: '11. Risks and fixes',
    plan90: '12. 90-day execution plan',
  },
};

// Honest fallback: a working framework the founder can act on without any market data from us.
// Every number here comes from the computed model or from the founder's own inputs; anything
// market-side is written as a blank the founder must fill and source themselves.
function templateSection(key, input, model, lang) {
  const ar = lang !== 'en';
  const cur = input.currency;
  const where = [input.city, input.market].filter(Boolean).join(' / ');
  const unit = input.unitLabel || (ar ? 'عملية بيع' : 'sale');
  const be = model.breakeven && model.breakeven.units != null ? fmt(model.breakeven.units) : '—';
  const net = model.year1 ? fmt(model.year1.net) : '—';
  const margin = fmt(model.margin);
  const marginPct = pct(model.marginPct);
  const startup = fmt(model.startupTotal);
  const fixedTotal = fmt(model.fixedTotal);
  const mkt = fmt((input.fixed || {}).marketing || 0);
  const sens = (i) => fmt(((model.sensitivity || [])[i] || {}).net);
  const negMonth = model.firstNegativeMonth ? String(model.firstNegativeMonth) : '';
  const T = ar ? {
    idea: [
      'الفكرة كما كتبتها: ' + (input.idea || '—'),
      'العميل الذي حددته: ' + (input.audience || 'غير محدد') + '. السوق: ' + (where || 'غير محدد') + '.',
      'الأرقام التي بنيت عليها الدراسة: سعر ' + fmt(input.price) + ' ' + cur + ' لكل ' + unit + '، تكلفة متغيرة ' + fmt(input.varCost) + ' ' + cur + '، هامش ' + margin + ' ' + cur + ' (' + marginPct + ')، وهدف ' + fmt(input.units) + ' ' + unit + ' شهريًا في البداية.',
      'هذا القسم إطار عمل قابل للتنفيذ، وليس تحليلًا آليًا: مزود التحليل الذكي لم يكن متاحًا وقت إنشاء الدراسة، فكل حكم في هذا القسم مكتوب كخطوة تنفذها وتتحقق منها بنفسك.',
      '- اكتب في سطر واحد: بتبيع إيه، لمين، وبكام. مثال: «أوصل عائلات القاهرة رحلة يوم كاملة مقابل ' + fmt(input.price) + ' ' + cur + ' للفرد».',
      '- اختبار المشكلة: اسأل 10 من جمهورك «إيه آخر مرة دفعت فيها فعلًا لحل المشكلة دي؟». لو أقل من 3 دفعوا، المشكلة ليست مؤلمة بالدرجة الكافية بعد.',
      '- اكتب 20 اسمًا لعميل محتمل تقدر تكلمهم هذا الأسبوع. لو مش لاقي 20، الجمهور المستهدف مكتوب بشكل عام أكثر من اللازم.',
      '- التمييز: سبب واحد يخلي العميل يختارك على البديل الحالي. لو السبب الوحيد «السعر»، هامش ' + marginPct + ' لن يصمد أمام منافس أرخص.',
      '- اختبر السعر: اسأل 5 عملاء محتملين «لو السعر ' + fmt(input.price) + ' ' + cur + '، تشتري؟» وسجّل الردّ الحرفي، مش ملخصه.',
      '- بوابة قرار: كمّل لو 3 من 10 قالوا نعم بسعرك، أو عدّل الفكرة أو السعر قبل أن تصرف على التأسيس.',
      '- تحقق بنفسك: هل الطلب موسمي؟ لو الإيراد كله في 3 شهور، خطة النقد في القسم 6 تحتاج احتياطيًا أكبر.',
    ],
    market: [
      'لا يوجد في هذا القسم رقم سوقي واحد، لأننا لا نخترع أرقامًا. الطريقة الصحيحة أن تحسب السوق من تحت لفوق بأرقامك أنت.',
      '- معادلة حجم السوق السنوي: عدد العملاء المحتملين × نسبة القادرين على الدفع × متوسط الشراء في السنة = حجم السوق بـ' + cur + '. اكتب الثلاثة بمصدر لكل رقم.',
      '- مصادر مقبولة: الجهاز المركزي للتعبئة العامة والإحصاء، الغرفة التجارية، تقرير قطاع منشور، أو بحث ميداني قمت به أنت. أي رقم بلا مصدر يُحذف.',
      '- استبيان 10 أسئلة على 20 عميلًا محتملًا في ' + (where || 'سوقك') + ': 3 عن المشكلة، 3 عن الحل الحالي وسعره، 2 عن السعر المقبول، 2 عن القناة التي يعرفك منها.',
      '- سجّل لكل عميل: بيدفع كام دلوقتي، لمين، وإيه أسوأ حاجة في البديل اللي بيستخدمه.',
      '- التقسيم: العملاء الأوائل (20% الذين يجلبون أول إيراد) وصفهم في سطر، والعملاء اللاحقون وصفهم في سطر. لو الوصف واحد، فأنت لم تقسّم بعد.',
      '- النطاق: حدد نطاق الخدمة جغرافيًا (كم كيلومترًا حول ' + (input.city || 'مدينتك') + ') والطاقة الأسبوعية، لأن السوق القابل للخدمة فعليًا أصغر من السوق الكلي.',
      '- قِس: نسبة من قال «نشتري» من إجمالي من سألتهم. أقل من 20% تعني أن الرسالة أو السعر يحتاجان تعديلًا قبل الإنفاق.',
    ],
    competitors: [
      'المنافس الحقيقي هو أي حل يأخذ فلوس العميل بدلًا منك، حتى لو اختلف شكله. لا تكتب منافسًا وهميًا، ولا تكتب «لا يوجد منافس» — هذا يعني أن البحث لم يبدأ.',
      '- اكتب 3 إلى 5 منافسين تعرفهم في ' + (where || 'سوقك') + '، ولكل واحد 5 حقول: الاسم، السعر، ما يقدمه، نقطة ضعفه، ومصدر المعلومة.',
      '- مصادر المعلومة المقبولة: زيارة، اتصال كعميل، صفحة السعر، أو عميل سابق استخدمه. السعر المعلن ليس دائمًا السعر المدفوع — اسأل عن الخصم والشروط.',
      '- اكتب 3 أسباب محددة يختارك بها العميل. لو لم تجد 3، فالتمييز غير محسوم ويجب حسمه قبل الإطلاق.',
      '- أرضية السعر: أقل سعر تنزل له ويظل الهامش موجبًا. سعرك ' + fmt(input.price) + ' ' + cur + ' وتكلفتك ' + fmt(input.varCost) + ' ' + cur + '، فأرضيتك تبدأ من ' + fmt(input.varCost) + ' ' + cur + ' + هامش مقبول تكتبه أنت.',
      '- ميزتك الحالية من الأرقام: هامش ' + margin + ' ' + cur + ' لكل ' + unit + '. لو منافسك يبيع بنفس السعر بتكلفة أقل، ميزتك لازم تكون في الخدمة أو السرعة أو التوزيع، مش في السعر.',
      '- راقب شهريًا: سعر المنافس الأول وأي عرض جديد. سطر واحد كل شهر يكفي، وتغيّر واحد منهم يغيّر خطتك.',
      '- تحقق بنفسك: هل يوجد منافس غير مباشر يغطي نفس الحاجة بسعر أقل (تجمّع، توصيل، تطبيق)؟ هذا أخطر من المنافس المباشر.',
    ],
    swot: [
      'استخدم هذا التحليل كأداة قرار، لا كقائمة. لكل بند اكتب إجراءً وتاريخًا، وإلا فهو وصف فقط.',
      '- القوة (3 بنود): كل قوة تحتاج دليلًا — رقم، مهارة، مورد، أو علاقة. قوتك من الأرقام: هامش ' + marginPct + ' وتكلفة تأسيس ' + startup + ' ' + cur + '.',
      '- الضعف (3 بنود): لكل ضعف إجراء تصحيحي وتاريخ. أضعف نقطة ظاهرة الآن: تحتاج ' + be + ' ' + unit + ' شهريًا للتعادل، فهل طاقتك التشغيلية تسمح؟',
      '- الفرصة (3 بنود): اكتبها قابلة للقياس، مثل «زيادة 20% في الطلبات من قناة ' + (input.channel || 'X') + ' في 60 يومًا».',
      '- التهديد (3 بنود): راجع جدول الحساسية في القسم 5. أسوأ سيناريو عندك صافي سنة ' + sens(5) + ' ' + cur + ' بدل ' + net + ' ' + cur + '.',
      '- ربط القرار: لو نقطة التعادل (' + be + ' شهريًا) أعلى من طاقتك، فالضعف الحقيقي تشغيلي وليس تسويقيًا — ابدأ بخطة التشغيل لا بالإعلان.',
      '- تحقق بنفسك: أي بند في هذا التحليل تغيّر خلال 90 يومًا؟ أعد تقييمه يوم 90 قبل أي توسّع.',
    ],
    marketing: [
      'القناة الأساسية التي اخترتها: ' + (input.channel || 'لم تُحدد بعد — حدد قناة واحدة فقط للبداية') + '. ميزانية التسويق الشهرية من مدخلاتك: ' + mkt + ' ' + cur + '.',
      '- سقف تكلفة العميل = هامش الوحدة = ' + margin + ' ' + cur + '. أي عميل تجيبه بتكلفة أعلى من ذلك خسارة، مهما كان شكل الحملة جيدًا.',
      '- توزيع الميزانية: 60% للقناة الأساسية، 25% لتجربة قناة ثانية، 15% محتوى وتصوير. لا تنفق أكثر من 25% على قناة لم تجربها.',
      '- عرض الافتتاح: اكتب العرض في سطر واحد مع تاريخ انتهاء. العرض بلا تاريخ لا يخلق إلحاحًا.',
      '- صفحة العرض يجب أن تحتوي: الوعد، السعر، ما يشمله بالتفصيل، صورًا حقيقية، وآلية حجز أو شراء في خطوتين على الأكثر.',
      '- خطة أربعة أسابيع: أسبوع 1 محتوى وصفحة عرض، أسبوع 2 أول 10 عملاء بسعر افتتاحي، أسبوع 3 إعلان صغير بميزانية محددة، أسبوع 4 مراجعة وقرار.',
      '- قِس ثلاثة أرقام فقط أسبوعيًا: تكلفة العميل، معدل التحويل من الزيارة إلى الشراء، ونسبة إعادة الشراء. سجّلها في جدول واحد.',
      '- قاعدة إيقاف: لو تكلفة العميل أعلى من الهامش لثلاثة أسابيع متتالية، غيّر القناة أو الرسالة — لا تنزل بالسعر.',
    ],
    operations: [
      'التشغيل هو المكان الذي تموت فيه الأفكار الجيدة. اكتب كل خطوة بمسؤول ووقت وأداة، وليس بالنية.',
      '- دورة الطلب: استلام ← تأكيد ← تنفيذ ← تسليم ← تحصيل. حدد لكل خطوة المسؤول والوقت والأداة.',
      '- الطاقة: كم ' + unit + ' تنفذ في اليوم؟ اضربها في 26 يومًا وقارنها بنقطة التعادل (' + be + ' شهريًا). لو الطاقة أقل، فالتعادل مستحيل بلا توظيف أو أتمتة.',
      '- الموردون: لكل مدخل رئيسي مورد بديل وسعره المكتوب. مورد واحد فقط يعني خطر توقف كامل عند أول مشكلة.',
      '- دورة النقد: هل تدفع للمورد قبل أن تقبض من العميل بأيام؟ اكتب الرقم. لو موجب، فهو ما يأكل رأس المال، وليس الربح.',
      '- الجودة: 3 معايير قبول مكتوبة، ومن له حق رفض العمل غير المطابق.',
      '- السجلات: مصروف يومي، عدد العمليات، وشكاوى العملاء. بلا سجل لا يوجد قرار، فقط انطباع.',
      '- أول توظيف: الدور الذي إذا اتعمل يفك عنك أكثر من 30% من وقتك. اكتبه الآن حتى لو التنفيذ بعد 6 شهور.',
      '- التكاليف الثابتة الشهرية من مدخلاتك: ' + fixedTotal + ' ' + cur + '. راجعها بندًا بندًا: أي بند لا يخدم عملية بيع مباشرة يُؤجل.',
    ],
    risks: [
      'سجّل المخاطر بأرقام، لا بمشاعر. كل خطر له احتمال وأثر بالجنيه وإجراء وقائي ومسؤول.',
      '- خطر الطلب: لو المبيعات أقل 20%، صافي السنة ' + sens(3) + ' ' + cur + ' بدل ' + net + ' ' + cur + '. الإجراء: بيع مسبق أو عربون قبل التوسع.',
      '- خطر السعر: لو السعر أقل 10%، صافي السنة ' + sens(1) + ' ' + cur + '. الإجراء: أرضية سعر مكتوبة والالتزام بها حتى لو العميل ضغط.',
      '- خطر النقد: ' + (negMonth ? 'الرصيد يصبح سالبًا في الشهر ' + negMonth : 'لا يظهر رصيد سالب خلال 12 شهرًا بافتراضاتك الحالية') + '. الإجراء: احتياطي نقدي يعادل شهرين من التكاليف الثابتة (' + fixedTotal + ' ' + cur + ' شهريًا).',
      '- خطر التكلفة: لو تكلفة الوحدة زادت 10%، الهامش ينزل من ' + margin + ' إلى ما يقرب من ' + fmt(Math.max(0, model.margin - input.varCost * 0.1)) + ' ' + cur + '. الإجراء: اتفاق سعر مع المورد الرئيسي.',
      '- خطر التنفيذ: الاعتماد على شخص واحد. الإجراء: توثيق الخطوات وتدريب بديل لكل دور حرج قبل أول عميل.',
      '- الخطر التنظيمي: التراخيص والضرائب والتأمين المطلوبة لنشاطك في ' + (where || 'بلدك') + '. تحقق من الجهة المختصة قبل الإطلاق — هذا البند لا تغطيه أي دراسة مالية.',
      '- قاعدة: أي خطر أثره أكبر من 20% من صافي السنة لازم يكون معاه إجراء مكتوب قبل أول عميل.',
    ],
    plan90: [
      'خطة 90 يومًا ببوابات قرار واضحة. كل أسبوع له مخرج واحد ملموس، لا مهام مفتوحة.',
      '- أسبوع 1: تحقق من الطلب (20 مقابلة) + حسم السعر النهائي وأرضيته.',
      '- أسبوع 2: صفحة العرض جاهزة + أول 5 عملاء تجريبيين + تسجيل التكاليف الفعلية مقابل التقديرية.',
      '- أسبوع 3 و4: 10 عمليات بيع حقيقية + قياس تكلفة العميل + تعديل الرسالة على أساس الاعتراضات المتكررة.',
      '- أسبوع 5 إلى 8: تثبيت القناة التي جابت أرخص عميل + كتابة إجراءات التشغيل خطوة بخطوة.',
      '- أسبوع 9 إلى 12: الوصول إلى ' + be + ' ' + unit + ' شهريًا أو تعديل الافتراضات بالأرقام الفعلية.',
      '- بوابات القرار في يوم 30 و60 و90: قارن الفعلي بالتقديري. فرق أكبر من 25% يعني تعديل الخطة، لا الاستمرار بنفس الافتراضات.',
      '- لوحة أسبوعية من 5 أرقام فقط: عدد العملاء المحتملين، عدد المبيعات، الإيراد، تكلفة العميل، الرصيد النقدي.',
      '- قرار نهاية 90 يومًا: توسّع، عدّل، أو أوقف. اكتب المعيار الذي ستحكم به الآن، قبل أن تبدأ، حتى لا يتحول القرار إلى تفاؤل.',
    ],
  } : {
    idea: [
      'Your idea as written: ' + (input.idea || '—'),
      'Audience: ' + (input.audience || 'not set') + '. Market: ' + (where || 'not set') + '.',
      'The figures this study is built on: price ' + fmt(input.price) + ' ' + cur + ' per ' + unit + ', variable cost ' + fmt(input.varCost) + ' ' + cur + ', margin ' + margin + ' ' + cur + ' (' + marginPct + '), starting volume ' + fmt(input.units) + ' per month.',
      'This section is a working framework, not machine analysis: the AI provider was unavailable when the study was built, so every judgement below is a step you run and verify yourself.',
      '- One line: what you sell, to whom, at what price. Example: "a full-day family trip for ' + fmt(input.price) + ' ' + cur + ' per person".',
      '- Problem test: ask 10 people in your audience "when did you last actually pay to solve this?". Fewer than 3 paying answers means the problem is not painful enough yet.',
      '- Write 20 named prospects you can call this week. If you cannot find 20, the audience is written too broadly.',
      '- Differentiation: one reason a customer picks you over what they use today. If the only reason is price, a ' + marginPct + ' margin will not survive a cheaper competitor.',
      '- Price test: ask 5 prospects "would you buy at ' + fmt(input.price) + ' ' + cur + '?" and record their exact words.',
      '- Decision gate: continue if 3 of 10 say yes at your price, or change the idea or price before spending on setup.',
      '- Verify yourself: is demand seasonal? If revenue sits in 3 months, the cash plan in section 6 needs a bigger buffer.',
    ],
    market: [
      'There is no market number in this section, because we do not invent them. Size the market bottom-up from your own figures.',
      '- Annual market formula: number of potential customers x share able to pay x average annual spend = annual market in ' + cur + '. Write all three with a source for each.',
      '- Acceptable sources: a national statistics agency, chamber of commerce, a published sector report, or your own field research. Any number without a source gets cut.',
      '- Ten-question survey with 20 prospects in ' + (where || 'your market') + ': 3 on the problem, 3 on their current solution and price, 2 on acceptable price, 2 on the channel that reaches them.',
      '- For each prospect record: what they pay today, to whom, and the worst part of that alternative.',
      '- Segmentation: describe the first buyers (the 20% that bring the first revenue) in one line and later buyers in another. If both lines read the same, you have not segmented yet.',
      '- Scope: set the service radius around ' + (input.city || 'your city') + ' and your weekly capacity. The serviceable market is smaller than the total market.',
      '- Measure: share of people who said yes out of everyone you asked. Under 20% means the message or the price needs work before you spend.',
    ],
    competitors: [
      'A competitor is any alternative that takes the customer money instead of you, even in a different shape. Do not invent one, and never write "no competitors" — that means research has not started.',
      '- List 3 to 5 competitors you know in ' + (where || 'your market') + ' with five fields each: name, price, what they offer, their weakness, and where you got the fact.',
      '- Acceptable sources: a visit, a call as a customer, a pricing page, or a former customer. The published price is often not the price paid — ask about discounts and terms.',
      '- Write 3 specific reasons a customer chooses you. If you cannot find 3, differentiation is unresolved and must be settled before launch.',
      '- Price floor: the lowest price you can charge with a positive margin. At ' + fmt(input.price) + ' ' + cur + ' against ' + fmt(input.varCost) + ' ' + cur + ' cost, your floor starts at ' + fmt(input.varCost) + ' ' + cur + ' plus an acceptable margin you define.',
      '- Your current edge from the numbers: ' + margin + ' ' + cur + ' margin per ' + unit + '. If a rival sells at the same price with a lower cost, your edge has to be service, speed or distribution, not price.',
      '- Watch monthly: the top competitor price and any new offer. One line a month is enough, and one change rewrites your plan.',
      '- Verify yourself: is there an indirect competitor covering the same need more cheaply (a bundle, delivery, an app)? That is more dangerous than a direct rival.',
    ],
    swot: [
      'Use this as a decision tool, not a list. Every item gets an action and a date, or it is only description.',
      '- Strengths (3): each needs evidence — a number, a skill, a supplier, a relationship. From the numbers: ' + marginPct + ' margin and ' + startup + ' ' + cur + ' setup cost.',
      '- Weaknesses (3): each gets a corrective action and a date. The visible weak point now: you need ' + be + ' ' + unit + ' a month to break even — can your capacity deliver that?',
      '- Opportunities (3): write them measurably, e.g. "20% more orders from ' + (input.channel || 'channel X') + ' within 60 days".',
      '- Threats (3): check the sensitivity table in section 5. Your worst case is ' + sens(5) + ' ' + cur + ' year-one net instead of ' + net + ' ' + cur + '.',
      '- Tie to a decision: if break-even (' + be + ' a month) is above your capacity, the real weakness is operational, not marketing — start with the operations plan.',
      '- Verify yourself: which item changed in 90 days? Re-score on day 90 before any expansion.',
    ],
    marketing: [
      'Primary channel: ' + (input.channel || 'not set — pick exactly one to start') + '. Monthly marketing budget from your inputs: ' + mkt + ' ' + cur + '.',
      '- Customer acquisition ceiling = your unit margin = ' + margin + ' ' + cur + '. Any customer costing more than that is a loss, however good the campaign looks.',
      '- Budget split: 60% primary channel, 25% one test channel, 15% content and photos. Never put more than 25% into an untested channel.',
      '- Opening offer: one line plus an end date. An offer without a deadline creates no urgency.',
      '- The offer page needs: the promise, the price, exactly what is included, real photos, and a booking or buying flow in two steps at most.',
      '- Four-week plan: week 1 content and offer page, week 2 first 10 customers at the opening price, week 3 a small paid test with a fixed budget, week 4 review and decide.',
      '- Measure three numbers weekly: cost per customer, visit-to-purchase rate, repeat rate. One table.',
      '- Stop rule: if cost per customer exceeds the margin for three straight weeks, change channel or message — do not cut the price.',
    ],
    operations: [
      'Operations is where good ideas die. Write every step with an owner, a time and a tool, not an intention.',
      '- Order cycle: receive, confirm, deliver, hand over, collect. For each step name the owner, the time and the tool.',
      '- Capacity: how many ' + unit + ' can you deliver a day? Multiply by 26 and compare with break-even (' + be + ' a month). If capacity is lower, break-even is impossible without hiring or automation.',
      '- Suppliers: for every key input, a backup supplier with a written price. A single supplier means a full stop at the first problem.',
      '- Cash cycle: do you pay suppliers before customers pay you? Write the number of days. If positive, that is what eats your capital, not your profit.',
      '- Quality: 3 written acceptance criteria and who may reject non-conforming work.',
      '- Records: daily spend, number of jobs, customer complaints. No records means no decisions, only impressions.',
      '- First hire: the role that frees more than 30% of your time. Write it now even if it happens in six months.',
      '- Fixed costs from your inputs: ' + fixedTotal + ' ' + cur + ' a month. Review line by line: any line that does not serve a sale directly can wait.',
    ],
    risks: [
      'Register risks in numbers, not feelings. Each risk gets a probability, a cost impact, a preventive action and an owner.',
      '- Demand risk: at 20% lower volume, year-one net is ' + sens(3) + ' ' + cur + ' instead of ' + net + ' ' + cur + '. Action: pre-sell or take deposits before expanding.',
      '- Price risk: at 10% lower price, year-one net is ' + sens(1) + ' ' + cur + '. Action: a written price floor you hold even under pressure.',
      '- Cash risk: ' + (negMonth ? 'the balance turns negative in month ' + negMonth : 'no negative balance within 12 months on your current assumptions') + '. Action: a cash buffer of two months of fixed costs (' + fixedTotal + ' ' + cur + ' a month).',
      '- Cost risk: a 10% rise in unit cost takes the margin from ' + margin + ' to about ' + fmt(Math.max(0, model.margin - input.varCost * 0.1)) + ' ' + cur + '. Action: a fixed price agreement with the main supplier.',
      '- Execution risk: dependence on one person. Action: documented steps and a trained backup for every critical role before the first customer.',
      '- Regulatory risk: licences, tax and insurance your activity needs in ' + (where || 'your country') + '. Confirm with the authority before launch — no financial study covers this.',
      '- Rule: any risk costing more than 20% of year-one net needs a written action before the first customer.',
    ],
    plan90: [
      'A 90-day plan with decision gates. Each week has one tangible output, not a list of open tasks.',
      '- Week 1: demand validation (20 interviews) and a final price with a floor.',
      '- Week 2: offer page live, first 5 trial customers, actual costs logged against the estimate.',
      '- Weeks 3 and 4: 10 real sales, cost per customer measured, message adjusted from repeated objections.',
      '- Weeks 5 to 8: lock the channel that produced the cheapest customer and write the operating steps down.',
      '- Weeks 9 to 12: reach ' + be + ' ' + unit + ' a month, or adjust the assumptions on real numbers.',
      '- Gates on day 30, 60 and 90: compare actual to estimate. A gap over 25% means changing the plan, not repeating the assumptions.',
      '- Weekly dashboard of five numbers only: prospects, sales, revenue, cost per customer, cash balance.',
      '- End-of-90 decision: expand, adjust or stop. Write the criterion now, before you start, so the decision is not optimism.',
    ],
  };
  const A = {
    idea: [
      'قالب سطر الفكرة: «أساعد [العميل] في [المشكلة] بـ[الحل] مقابل [السعر]». اكتبه قبل أي شيء آخر واقرأه على 3 أشخاص من جمهورك.',
      'معيار القبول: 3 من 10 عملاء محتملين يدفعون عربونًا قبل أن تنفق على التأسيس.',
    ],
    market: [
      'قالب جدول البحث الميداني: اسم العميل | بيدفع كام دلوقتي | لمين | أكبر شكوى | موافق على سعرك؟ — 5 صفوف على الأقل.',
      'معيار القبول: 20 استبيانًا مكتملًا، ومصدر مكتوب لكل رقم سوقي يدخل الدراسة.',
    ],
    competitors: [
      'قالب بطاقة منافس: الاسم | السعر | ما يقدمه | نقطة الضعف | المصدر (زيارة / اتصال / صفحة / عميل سابق) — من 3 إلى 5 بطاقات.',
      'معيار القبول: سعر مؤكد بالاتصال، وليس سعرًا معلنًا على صفحة.',
    ],
    swot: [
      'قالب: أربعة مربعات × 3 بنود، وبجانب كل بند عمود «الإجراء» و«التاريخ» و«المسؤول».',
      'معيار القبول: كل ضعف وكل تهديد له إجراء مكتوب بتاريخ، وإلا فالبند وصف لا خطة.',
    ],
    marketing: [
      'قالب اللوحة الأسبوعية: الأسبوع | الإنفاق | عدد العملاء | تكلفة العميل | نسبة التحويل | نسبة إعادة الشراء.',
      'معيار القبول: تكلفة العميل أقل من هامش الوحدة (' + margin + ' ' + cur + ') لثلاثة أسابيع متتالية.',
    ],
    operations: [
      'قالب دورة الطلب: الخطوة | المسؤول | الوقت | الأداة | معيار الجودة — صف لكل خطوة من الاستلام للتحصيل.',
      'معيار القبول: خطوة واحدة على الأقل لها بديل مدرَّب قبل أول عميل.',
    ],
    risks: [
      'قالب سجل المخاطر: الخطر | الاحتمال | الأثر بالجنيه | الإجراء الوقائي | المسؤول | تاريخ المراجعة.',
      'معيار القبول: 5 مخاطر مسجلة على الأقل، وأكبرها أثرًا له إجراء منفَّذ قبل أول عميل.',
    ],
    plan90: [
      'قالب خطة الأسبوع: المخرج | المسؤول | تاريخ التسليم | الرقم المستهدف | الحالة.',
      'معيار القبول: مخرج ملموس واحد لكل أسبوع، وبوابات قرار في يوم 30 و60 و90.',
    ],
  };
  const AEN = {
    idea: [
      'Idea line template: "I help [customer] with [problem] through [solution] for [price]". Write it first and read it to 3 people in your audience.',
      'Acceptance: 3 of 10 prospects pay a deposit before you spend on setup.',
    ],
    market: [
      'Field research table: customer | what they pay today | to whom | biggest complaint | would they pay your price? — at least 5 rows.',
      'Acceptance: 20 completed surveys and a written source for every market figure that enters the study.',
    ],
    competitors: [
      'Competitor card: name | price | what they offer | weakness | source (visit / call / page / former customer) — 3 to 5 cards.',
      'Acceptance: a price confirmed by a call, not a published page price.',
    ],
    swot: [
      'Template: four boxes x 3 items, each with an Action, an Owner and a Date column.',
      'Acceptance: every weakness and threat has a dated action, or it is description rather than a plan.',
    ],
    marketing: [
      'Weekly board: week | spend | customers | cost per customer | conversion rate | repeat rate.',
      'Acceptance: cost per customer below the unit margin (' + margin + ' ' + cur + ') for three straight weeks.',
    ],
    operations: [
      'Order cycle template: step | owner | time | tool | quality bar — one row per step from receiving to collection.',
      'Acceptance: at least one step has a trained backup before the first customer.',
    ],
    risks: [
      'Risk register: risk | probability | cost impact | preventive action | owner | review date.',
      'Acceptance: at least 5 risks logged, and the largest one has an executed action before the first customer.',
    ],
    plan90: [
      'Weekly plan template: output | owner | due date | target number | status.',
      'Acceptance: one tangible output per week, and a decision gate on day 30, 60 and 90.',
    ],
  };
  const extra = ((ar ? A : AEN)[key] || []);
  const body = (T[key] || []).concat(extra);
  return { key, heading: HEADINGS[ar ? 'ar' : 'en'][key], text: body.join('\n'), source: 'template', framework: true };
}

function aiPrompt(input, model, lang) {
  const ar = lang !== 'en';
  const cur = input.currency;
  const facts = [
    'idea=' + input.idea, 'audience=' + input.audience, 'city=' + input.city, 'market=' + input.market,
    'currency=' + cur, 'channel=' + input.channel, 'capital=' + input.capital, 'setup_total=' + model.startupTotal,
    'price=' + input.price, 'variable_cost=' + input.varCost, 'units_start=' + input.units, 'growth=' + input.growth + '%',
    'fixed_monthly=' + model.fixedTotal, 'margin_pct=' + model.marginPct,
    'breakeven_units=' + (model.breakeven.units === null ? 'n/a' : model.breakeven.units),
    'year1_revenue=' + model.year1.revenue, 'year1_net=' + model.year1.net,
  ].join(' | ');
  const keys = QUAL_KEYS.join(', ');
  const sys = ar
    ? 'أنت محلل أعمال عملي داخل منصة EDARA. تكتب بالعربية الفصحى المبسطة. قواعد صارمة: (1) لا تختلق أرقامًا سوقية أو نتائج بحث أو أسماء منافسين أو إحصاءات — أي رقم سوقي تكتبه لازم يكون مشروطًا بمصدر يطلبه من صاحب المشروع. (2) استخدم الأرقام المالية المعطاة لك كما هي، ولا تغيّرها. (3) كن محددًا وعمليًا: خطوات، قرارات، معايير قياس. (4) نص عادي فقط بدون جداول أو رموز تنسيق. (5) لكل قسم ابدأ بسطر "### " يحتوي اسم القسم ثم اكتب 3 إلى 6 أسطر أو نقاط تبدأ بـ "- ". (6) اختم كل قسم بجملة واحدة تحدد ما يجب على صاحب المشروع التحقق منه بنفسه.'
    : 'You are a practical business analyst inside EDARA. Rules: (1) never invent market figures, research results, competitor names or statistics — any market number must be framed as something the founder has to source. (2) Use the supplied financial figures exactly; never change them. (3) Be specific and practical: steps, decisions, metrics. (4) Plain text only, no tables or formatting marks. (5) For each section start a line with "### " then 3-6 lines or "- " bullets. (6) End each section with one line on what the founder must verify themselves.';
  const user = (ar ? 'بيانات المشروع: ' : 'Project data: ') + facts + '\n' +
    (ar ? 'اكتب هذه الأقسام بالترتيب، كل قسم بترويسة "### " بالاسم المطلوب: ' : 'Write these sections in this order, each headed with "### " and the exact name: ') + keys + '\n' +
    (ar ? 'الأقسام: idea (تحليل الفكرة)، market (تحليل السوق والعملاء)، competitors (دراسة المنافسين)، swot (تحليل SWOT)، marketing (خطة التسويق)، operations (خطة التشغيل)، risks (المخاطر والحلول)، plan90 (خطة تنفيذ 90 يومًا). استخدم أسماء الأقسام الإنجليزية في الترويسة فقط.' : 'Sections: idea, market, competitors, swot, marketing, operations, risks, plan90. Use the English key as the heading.');
  return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}

// Heading aliases per section. Matching takes the longest alias that hits, so a "marketing"
// heading never collapses into "market" and Arabic headings are recognised without the number.
const SECTION_ALIASES = {
  idea: ['idea', 'الفكرة', 'تحليل الفكرة'],
  market: ['market', 'السوق', 'تحليل السوق', 'السوق والعملاء'],
  competitors: ['competitors', 'المنافسين', 'دراسة المنافسين'],
  swot: ['swot', 'سوات'],
  marketing: ['marketing', 'التسويق', 'خطة التسويق'],
  operations: ['operations', 'التشغيل', 'خطة التشغيل'],
  risks: ['risks', 'المخاطر', 'المخاطر والحلول'],
  plan90: ['plan90', 'plan 90', 'خطة تنفيذ', 'خطة 90', '90 يوم'],
};

function parseAiSections(text) {
  const map = {};
  const parts = String(text || '').split(/\n?\s*#{1,4}\s+/).map((s) => s.trim()).filter(Boolean);
  for (const p of parts) {
    const nl = p.indexOf('\n');
    const head = (nl === -1 ? p : p.slice(0, nl)).toLowerCase();
    const body = nl === -1 ? '' : p.slice(nl + 1).trim();
    let hit = null, best = 0;
    for (const k of QUAL_KEYS) {
      for (const a of (SECTION_ALIASES[k] || [k])) {
        const al = a.toLowerCase();
        if (head.includes(al) && al.length > best) { hit = k; best = al.length; }
      }
    }
    if (hit && body) map[hit] = body;
  }
  return map;
}

// assemble the 12 sections in the master-prompt order
function buildSections(input, model, lang, aiMap) {
  const ar = lang !== 'en';
  const modelSecs = modelSections(input, model, lang);
  const byKey = {};
  modelSecs.forEach((s) => { byKey[s.key] = s; });
  const ai = aiMap || {};
  const qual = (key) => {
    const v = ai[key];
    const text = typeof v === 'string' ? v : (v && v.text);
    if (text) return { key, heading: HEADINGS[ar ? 'ar' : 'en'][key], text, source: (v && v.source) || 'ai' };
    return templateSection(key, input, model, lang);
  };
  return [
    qual('idea'), qual('market'), qual('competitors'),
    byKey.costs, byKey.revenue, byKey.cashflow, byKey.breakeven,
    qual('swot'), qual('marketing'), qual('operations'), qual('risks'), qual('plan90'),
  ].filter(Boolean);
}

module.exports = {
  MONTHS_AR, MONTHS_EN, HEADINGS, QUAL_KEYS,
  normalizeInput, computeModel, buildSections, modelSections, templateSection,
  aiPrompt, parseAiSections, fmt, pct,
};
