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

// Honest fallback: a framework that names exactly what the founder must fill in.
// It never states a market size, a competitor name or a demand figure we do not have.
function templateSection(key, input, model, lang) {
  const ar = lang !== 'en';
  const cur = input.currency;
  const where = [input.city, input.market].filter(Boolean).join(' / ');
  const body = {
    idea: ar
      ? 'الفكرة كما كتبتها: ' + (input.idea || '—') + '\n\n' +
        'اختبار سريع قبل أي شيء آخر: هل تحل مشكلة يدفع الناس مقابلها اليوم؟ اكتب في سطر واحد: العميل، المشكلة، الحل، ولماذا أنت. ' +
        'الجمهور المستهدف الذي حددته: ' + (input.audience || 'غير محدد') + '. السوق: ' + (where || 'غير محدد') + '.\n' +
        'نموذج الإيراد من أرقامك: ' + fmt(input.price) + ' ' + cur + ' لكل ' + (input.unitLabel || 'عملية بيع') + '، وهدف ' + fmt(input.units) + ' عملية شهريًا في البداية.'
      : 'Your idea as written: ' + (input.idea || '—') + '\n\nQuick test first: does it solve a problem people already pay to solve? Write one line: customer, problem, solution, why you. Target audience: ' + (input.audience || 'not set') + '. Market: ' + (where || 'not set') + '. Revenue model from your numbers: ' + fmt(input.price) + ' ' + cur + ' per ' + (input.unitLabel || 'sale') + ', aiming at ' + fmt(input.units) + ' sales per month to start.',
    market: ar
      ? 'الأرقام السوقية الحقيقية (حجم السوق، عدد العملاء المحتملين، متوسط الإنفاق) لازم تجيبها من مصدر معلن: الجهاز المركزي للتعبئة العامة والإحصاء، غرفة تجارية، تقرير قطاع، أو بحث ميداني بسيط. إدارة لا تخترع هذه الأرقام.\n' +
        'اعمل استبيانًا من 10 أسئلة على 20 عميلًا محتملًا في ' + (where || 'سوقك') + '، وسجّل: كم يدفعون حاليًا؟ من يقدم لهم هذا الحل؟ وما الذي يشتكون منه؟\n' +
        'قسّم عملاءك: من يشتري أولًا (الـ 20% اللي هيجيبوا أول إيراد) ومن يشتري لاحقًا.'
      : 'Real market figures (market size, number of potential customers, average spend) must come from a stated source: a statistics agency, chamber of commerce, sector report or your own field research. EDARA does not invent them.\nRun a 10-question survey with 20 potential customers in ' + (where || 'your market') + ' and record what they pay today, who serves them and what they complain about.\nSegment them: who buys first (the 20% that bring the first revenue) and who buys later.',
    competitors: ar
      ? 'اكتب 3–5 منافسين حقيقيين تعرفهم في ' + (where || 'سوقك') + '، ولكل واحد: الاسم، السعر، ما يقدمه، ونقطة ضعفه التي تستغلها. ' +
        'لا تكتب منافسًا وهميًا. لو مش عارف منافسًا واحدًا فهذه إشارة خطر: معناها إنك لم تبحث في السوق بعد.\n' +
        'ميزتك المقترحة من أرقامك: سعر ' + fmt(input.price) + ' ' + cur + ' مقابل تكلفة ' + fmt(input.varCost) + ' ' + cur + '، أي هامش ' + pct(model.marginPct) + '.'
      : 'List 3–5 real competitors you know in ' + (where || 'your market') + ': name, price, what they offer and the weakness you can use. Do not invent one. If you cannot name a single competitor, that is a warning sign: the market research has not been done yet.\nYour proposed edge from your numbers: price ' + fmt(input.price) + ' ' + cur + ' against cost ' + fmt(input.varCost) + ' ' + cur + ', a ' + pct(model.marginPct) + ' margin.',
    swot: ar
      ? 'قوة: هامش ' + pct(model.marginPct) + ' لكل ' + (input.unitLabel || 'عملية') + ' وتكلفة تأسيس ' + fmt(model.startupTotal) + ' ' + cur + '.\n' +
        'ضعف: تحتاج ' + (model.breakeven.units === null ? '—' : fmt(model.breakeven.units)) + ' عملية شهريًا للتعادل.\n' +
        'فرصة: القناة التي اخترتها (' + (input.channel || 'غير محددة') + ') لو أثبتت تكلفة استقطاب منخفضة.\n' +
        'تهديد: منافس أرخص أو تغيّر في تكلفة الوحدة يقلب الهامش بسرعة — راجع جدول الحساسية في القسم 5.'
      : 'Strength: ' + pct(model.marginPct) + ' margin per ' + (input.unitLabel || 'sale') + ' and setup cost of ' + fmt(model.startupTotal) + ' ' + cur + '.\nWeakness: you need ' + (model.breakeven.units === null ? '—' : fmt(model.breakeven.units)) + ' sales a month to break even.\nOpportunity: your chosen channel (' + (input.channel || 'not set') + ') if acquisition cost stays low.\nThreat: a cheaper competitor or a jump in unit cost flips the margin quickly — see the sensitivity table in section 5.',
    marketing: ar
      ? 'القناة الأساسية: ' + (input.channel || 'حددها') + '. ميزانية التسويق الشهرية من مدخلاتك: ' + fmt(input.fixed.marketing) + ' ' + cur + '.\n' +
        'خطة 4 أسابيع: أسبوع 1 محتوى تعريفي وصفحة عرض واضحة، أسبوع 2 عرض تجريبي أو سعر افتتاحي، أسبوع 3 إعلان مدفوع صغير بميزانية محددة وقياس تكلفة العميل، أسبوع 4 مراجعة الأرقام وتكرار ما نجح فقط.\n' +
        'قِس شيئين فقط: تكلفة الحصول على عميل، ومعدل إعادة الشراء. لو تكلفة العميل أكبر من هامشك، الإعلان خسارة.'
      : 'Primary channel: ' + (input.channel || 'pick one') + '. Monthly marketing budget from your inputs: ' + fmt(input.fixed.marketing) + ' ' + cur + '.\n4-week plan: week 1 clear offer page and intro content, week 2 trial or opening price, week 3 small paid test with a fixed budget and measured cost per customer, week 4 review and repeat only what worked.\nMeasure two things: customer acquisition cost and repeat rate. If acquisition cost is above your margin, the ads lose money.',
    operations: ar
      ? 'التشغيل اليومي: من يستقبل الطلب، من ينفذه، ومن يتابع التحصيل؟ اكتب اسمًا أو دورًا لكل خطوة. لو خطوة واحدة مسؤولها "أنا" فقط، فهي أول نقطة توقف لو المشروع كبر.\n' +
        'المخزون أو الطاقة التشغيلية: كم ' + (input.unitLabel || 'عملية') + ' تقدر تنفذ في اليوم؟ اضربها في 26 يومًا وقارنها بنقطة التعادل (' + (model.breakeven.units === null ? '—' : fmt(model.breakeven.units)) + ' شهريًا).'
      : 'Daily operations: who takes the order, who delivers it, who collects the money? Name a person or role for each step. Any step that only "me" owns is the first thing to break when you grow.\nCapacity: how many ' + (input.unitLabel || 'sales') + ' can you deliver per day? Multiply by 26 days and compare with break-even (' + (model.breakeven.units === null ? '—' : fmt(model.breakeven.units)) + ' per month).',
    risks: ar
      ? 'خطر نقدي: ' + (model.firstNegativeMonth ? 'الرصيد يصبح سالبًا في الشهر ' + model.firstNegativeMonth : 'لا يظهر رصيد سالب في 12 شهرًا بافتراضاتك') + '. الحل: احتياطي نقدي أو تأخير التوسع.\n' +
        'خطر سعري: لو نزل السعر 10%، صافي السنة يصبح ' + fmt((model.sensitivity[1] || {}).net) + ' ' + cur + ' بدل ' + fmt(model.year1.net) + '.\n' +
        'خطر طلب: لو المبيعات 20% أقل، صافي السنة ' + fmt((model.sensitivity[3] || {}).net) + ' ' + cur + '.\n' +
        'خطر تنفيذي: الاعتماد على شخص واحد أو مورد واحد. اكتب بديلًا لكل منهما قبل الإطلاق.'
      : 'Cash risk: ' + (model.firstNegativeMonth ? 'the balance goes negative in month ' + model.firstNegativeMonth : 'no negative balance within 12 months on your assumptions') + '. Fix: cash buffer or slower expansion.\nPrice risk: at 10% lower price, year-one net becomes ' + fmt((model.sensitivity[1] || {}).net) + ' ' + cur + ' instead of ' + fmt(model.year1.net) + '.\nDemand risk: at 20% lower volume, year-one net is ' + fmt((model.sensitivity[3] || {}).net) + ' ' + cur + '.\nExecution risk: dependence on one person or one supplier. Name a backup for each before launch.',
    plan90: ar
      ? 'أيام 1–30: تحقق من الطلب (استبيان 20 عميلًا)، حدد السعر النهائي، جهّز صفحة العرض، وسجّل التكاليف الفعلية مقابل التقديرية.\n' +
        'أيام 31–60: أول 10 عمليات بيع حقيقية، قياس تكلفة الحصول على العميل، وضبط التكلفة المتغيرة.\n' +
        'أيام 61–90: الوصول إلى ' + (model.breakeven.units === null ? 'نقطة التعادل' : fmt(model.breakeven.units) + ' ' + (input.unitLabel || 'عملية') + ' شهريًا') + ' أو تعديل الافتراضات بناءً على الأرقام الفعلية، ثم قرار: توسّع أو عدّل أو أوقف.'
      : 'Days 1–30: validate demand (20-customer survey), set the final price, build the offer page, and log actual costs against the estimate.\nDays 31–60: first 10 real sales, measure acquisition cost, tune the variable cost.\nDays 61–90: reach ' + (model.breakeven.units === null ? 'break-even' : fmt(model.breakeven.units) + ' sales per month') + ' or adjust the assumptions on real numbers, then decide: expand, adjust or stop.',
  };
  return { key, heading: HEADINGS[ar ? 'ar' : 'en'][key], text: body[key], source: 'template' };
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

function parseAiSections(text) {
  const map = {};
  const parts = String(text || '').split(/\n?\s*###\s+/).map((s) => s.trim()).filter(Boolean);
  for (const p of parts) {
    const nl = p.indexOf('\n');
    const head = (nl === -1 ? p : p.slice(0, nl)).toLowerCase();
    const body = nl === -1 ? '' : p.slice(nl + 1).trim();
    const hit = QUAL_KEYS.find((k) => head.includes(k) || head.includes(HEADINGS.ar[k].replace(/^\d+\.\s*/, '')) || head.includes(HEADINGS.en[k].replace(/^\d+\.\s*/, '').toLowerCase()));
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
