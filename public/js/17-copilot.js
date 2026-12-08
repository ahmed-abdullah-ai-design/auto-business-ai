// EDARA 2.0 — Business Copilot (idea -> 12-section study with a real financial model),
// my studies, comparison and the paid professional report. Loads after 12-edara-ai.js.
(function () {
  const L = (ar, en) => (state.lang === 'en' ? en : ar);
  const cur = () => (state.user && state.user.currency) || 'EGP';
  const n = (v) => { const x = Number(String(v == null ? '' : v).replace(/[,\s]/g, '')); return Number.isFinite(x) ? x : 0; };
  const LRM = '\u200E';
  const m = (v, c) => LRM + (Number(v) || 0).toLocaleString('en', { maximumFractionDigits: 0 }) + ' ' + (c || cur()) + LRM;
  const pct = (v) => LRM + (Number(v) || 0).toLocaleString('en', { maximumFractionDigits: 1 }) + '%' + LRM;

  const S = { study: null, report: null, entitled: false, list: [], busy: false, editing: {}, timer: null };

  function msg(id, html, color) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = `<p class="muted" style="margin-top:10px;color:${color || 'var(--muted)'}">${html}</p>`;
  }
  function errText(e) {
    const d = (e && (e.detail || e.error)) || (e && e.message) || '';
    const s = String(d);
    if (s.indexOf('no_credits') !== -1) return L('لا يوجد رصيد كفاية. الرصيد بيتجدد مع خطتك.', 'Not enough credits. Credits renew with your plan.');
    if (s.indexOf('limit_reached') !== -1) return L('وصلت لحد الاستخدام اليومي في خطتك.', 'You reached your plan daily limit.');
    if (s.indexOf('project_limit') !== -1) return L('وصلت لحد المشاريع في خطتك.', 'You reached your plan project limit.');
    if (s.indexOf('rate_limited') !== -1) return L('محاولات كتير في وقت قصير. استنى دقيقة.', 'Too many requests. Wait a minute.');
    if (s.indexOf('idea_required') !== -1) return L('اكتب فكرة المشروع الأول.', 'Write the business idea first.');
    if (s.indexOf('auth_required') !== -1) return L('سجّل دخولك الأول.', 'Please log in first.');
    if (s.indexOf('too_many_pending') !== -1) return L('عندك طلبات دفع قيد المراجعة. استنى تأكيدها.', 'You already have payments pending review.');
    if (s.indexOf('provider_unavailable') !== -1) return L('مزود التحليل الذكي لسه غير متاح. جرّب تاني بعد شوية.', 'The AI provider is still unavailable. Try again shortly.');
    return L('تعذر إتمام الطلب: ', 'Request failed: ') + s.slice(0, 140);
  }

  // ---------- small render helpers ----------
  function richText(text) {
    const lines = String(text || '').split(/\n/);
    let out = '', bullets = [];
    const flush = () => { if (bullets.length) { out += '<ul>' + bullets.map((b) => `<li>${b}</li>`).join('') + '</ul>'; bullets = []; } };
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) { flush(); continue; }
      if (/^[-•*]\s+/.test(line)) bullets.push(esc(line.replace(/^[-•*]\s+/, '')));
      else { flush(); out += `<p>${esc(line)}</p>`; }
    }
    flush();
    return out;
  }
  function tableHTML(t) {
    if (!t || !t.headers) return '';
    return `<div class="tbl-wrap"><table class="fin"><thead><tr>${t.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${t.rows.map((r) => `<tr>${r.map((c, i) => `<td${i === 0 ? ' class="lead"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function axisFmt(v) {
    const n = Math.abs(v);
    if (n >= 1000000) return (v / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1000) return Math.round(v / 1000) + 'k';
    return String(Math.round(v));
  }

  function svgRevenue(model, c) {
    const rows = model.monthly || [];
    if (!rows.length) return '';
    const W = 720, H = 240, pad = 34, padL = 64, bw = (W - padL - pad) / rows.length;
    const max = Math.max.apply(null, rows.map((r) => Math.max(r.revenue, r.variable + r.fixed, 1))) * 1.12;
    const y = (v) => H - pad - (Math.max(0, v) / max) * (H - pad * 2);
    let bars = '';
    rows.forEach((r, i) => {
      const x = padL + i * bw + bw * 0.12;
      const w = bw * 0.34;
      bars += `<rect x="${x.toFixed(1)}" y="${y(r.revenue).toFixed(1)}" width="${w.toFixed(1)}" height="${(H - pad - y(r.revenue)).toFixed(1)}" fill="#d9ab43" rx="2"/>`;
      bars += `<rect x="${(x + w + 2).toFixed(1)}" y="${y(r.variable + r.fixed).toFixed(1)}" width="${w.toFixed(1)}" height="${(H - pad - y(r.variable + r.fixed)).toFixed(1)}" fill="#4c8de8" rx="2"/>`;
      bars += `<text x="${(x + bw * 0.4).toFixed(1)}" y="${H - 12}" font-size="9" fill="#9fb0c9" text-anchor="middle">${i + 1}</text>`;
    });
    const grid = [0, max / 2.24, max / 1.12].map((t) => `<line x1="${padL}" y1="${y(t).toFixed(1)}" x2="${W - pad}" y2="${y(t).toFixed(1)}" style="stroke:#e6ebf3" stroke-width="1"/><text x="${padL - 26}" y="${(y(t) + 3).toFixed(1)}" font-size="9" fill="#7b8aa3" text-anchor="middle" direction="ltr">${axisFmt(t)}</text>`).join('');
    return `<div class="legend"><span><i style="background:#d9ab43"></i>${esc(L('الإيراد', 'Revenue'))}</span>
      <span><i style="background:#4c8de8"></i>${esc(L('إجمالي التكاليف', 'Total cost'))}</span>
      <span class="muted">${esc(c || '')}</span></div>
      <svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(L('الإيراد مقابل التكلفة شهريًا', 'Monthly revenue against cost'))}">
      ${grid}
      <line x1="${padL}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" style="stroke:#223e6b"/>
      ${bars}</svg>`;
  }

  function svgCash(model, c) {
    const rows = model.cash || [];
    if (!rows.length) return '';
    const W = 720, H = 220, pad = 34, padL = 64;
    const vals = [model.openingCash].concat(rows.map((r) => r.closing));
    const max0 = Math.max.apply(null, vals.concat([1]));
    const min0 = Math.min.apply(null, vals.concat([0]));
    const head = Math.max(1, max0 - min0);
    const max = max0 + head * 0.14;
    const min = min0 - head * 0.02;
    const span = Math.max(1, max - min);
    const x = (i) => padL + (i / (vals.length - 1)) * (W - padL - pad);
    const y = (v) => H - pad - ((v - min) / span) * (H - pad * 2);
    const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const zero = y(0).toFixed(1);
    const ticks = [max0, (max0 + min0) / 2, min0];
    const grid = ticks.map((t) => `<line x1="${padL}" y1="${y(t).toFixed(1)}" x2="${W - pad}" y2="${y(t).toFixed(1)}" style="stroke:#e6ebf3" stroke-width="1"/><text x="${padL - 26}" y="${(y(t) + 3).toFixed(1)}" font-size="9" fill="#7b8aa3" text-anchor="middle" direction="ltr">${axisFmt(t)}</text>`).join('');
    return `<div class="legend"><span><i style="background:#3fbf7f"></i>${esc(L('الرصيد النقدي', 'Cash balance'))}</span>
      <span><i style="background:#e05c5c"></i>${esc(L('صفر', 'Zero'))}</span><span class="muted">${esc(c || '')}</span></div>
      <svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(L('الرصيد النقدي', 'Cash balance'))}">
      ${grid}
      <line x1="${padL}" y1="${zero}" x2="${W - pad}" y2="${zero}" style="stroke:#e05c5c" stroke-dasharray="4 4"/>
      <polyline points="${pts}" fill="none" stroke="#3fbf7f" stroke-width="2.5"/>
      ${vals.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.5" fill="#3fbf7f"/>`).join('')}
      </svg>`;
  }

  function kpis(model, c) {
    const be = model.breakeven || {};
    const y1 = model.year1 || {};
    const cards = [
      [L('إيراد السنة الأولى', 'Year-1 revenue'), m(y1.revenue, c)],
      [L('صافي ربح السنة الأولى', 'Year-1 net profit'), m(y1.net, c)],
      [L('نقطة التعادل شهريًا', 'Monthly break-even'), be.units == null ? '—' : be.units.toLocaleString('en') + ' ' + L('عملية', 'units')],
      [L('الشهر اللي يوصل للتعادل', 'Break-even month'), be.month ? L('الشهر ', 'Month ') + be.month : L('أكثر من سنة', 'Beyond 12 months')],
      [L('هامش الربح للوحدة', 'Margin per unit'), pct(model.marginPct)],
      [L('أقل رصيد نقدي', 'Lowest cash'), m(model.lowestCash, c)],
    ];
    return `<div class="grid cols3" style="margin:14px 0">${cards.map((x) => `<div class="kpi"><div class="k-l">${esc(x[0])}</div><div class="k-v">${esc(x[1])}</div></div>`).join('')}</div>`;
  }

  function warningsHTML(model) {
    const w = model.warnings || [];
    if (!w.length) return '';
    return `<div class="card warn" style="border-color:#8a6a1f;margin:12px 0"><h3>${esc(L('تحذيرات على أرقامك', 'Warnings on your numbers'))}</h3>
      <ul>${w.map((x) => `<li>${esc(state.lang === 'en' ? x.en : x.ar)}</li>`).join('')}</ul></div>`;
  }

  // ---------- the form ----------
  const STARTUP_ROWS = [
    ['equipment', 'تجهيزات ومعدات', 'Equipment'],
    ['licences', 'تراخيص وأوراق', 'Licences and paperwork'],
    ['deposit', 'إيجار مقدم / تأمين', 'Deposit / advance rent'],
    ['stock', 'مخزون أول', 'Opening stock'],
    ['launch', 'تسويق الإطلاق', 'Launch marketing'],
    ['other', 'أخرى', 'Other'],
  ];

  function field(name, label, opts) {
    const o = opts || {};
    return `<label>${esc(label)}${o.req ? ' *' : ''}</label>
      <input name="${name}" type="${o.type || 'text'}" ${o.value != null ? `value="${esc(o.value)}"` : ''} ${o.step ? `step="${o.step}"` : ''} ${o.min != null ? `min="${o.min}"` : ''} placeholder="${esc(o.ph || '')}">`;
  }

  // wide tables scroll inside their wrapper on a phone; say so instead of letting a column look cut
  function hintOverflow() {
    document.querySelectorAll('.tbl-wrap').forEach((w) => {
      if (w.scrollWidth > w.clientWidth + 4 && !w.previousElementSibling?.classList?.contains('tbl-hint')) {
        const h = document.createElement('div');
        h.className = 'tbl-hint';
        h.textContent = L('اسحب الجدول أفقيًا لرؤية باقي الأعمدة', 'Swipe the table sideways for the remaining columns');
        w.parentNode.insertBefore(h, w);
      }
    });
  }

  // ---------- provider health ----------
  let HEALTH = null, HEALTH_AT = 0;
  async function loadHealth(force) {
    if (!force && HEALTH && Date.now() - HEALTH_AT < 120000) return HEALTH;
    try { HEALTH = await api('/copilot/health'); } catch (e) { HEALTH = { ok: false, ai_enabled: false }; }
    HEALTH_AT = Date.now();
    return HEALTH;
  }
  function paintHealth() {
    const el = document.getElementById('cp-health');
    if (!el || !HEALTH) return;
    if (HEALTH.ok) {
      el.innerHTML = `<p class="muted" style="font-size:.8rem">${esc(L('التحليل الذكي شغال: الدراسة هتطلع بتحليل مكتوب لكل قسم فوق الأرقام المحسوبة.', 'AI analysis is up: the study will include written analysis for every section on top of the computed figures.'))}</p>`;
    } else if (!HEALTH.ai_enabled) {
      el.innerHTML = `<div class="card warn" style="border-color:#8a6a1f;margin:10px 0"><b>${esc(L('التحليل الذكي غير مُفعّل على المنصة بعد.', 'AI analysis is not enabled on the platform yet.'))}</b>
        <p style="margin:6px 0 0">${esc(L('الدراسة هتطلع نسخة إطار عمل عملية، والأقسام المالية محسوبة بالكامل. النسخة دي مجانية ومش بتخصم كريدت.', 'The study will be a working framework version, with the financial sections fully computed. This version is free and takes no credit.'))}</p></div>`;
    } else {
      el.innerHTML = `<div class="card warn" style="border-color:#8a6a1f;margin:10px 0"><b>${esc(L('مزود التحليل الذكي غير متاح حاليًا.', 'The AI provider is unavailable right now.'))}</b>
        <p style="margin:6px 0 0">${esc(L('لو بنيت الدراسة الآن هتطلع «نسخة إطار عمل»: كل قسم فيه خطوات وقوالب وأرقام تحسبها بنفسك، والأقسام المالية محسوبة بالكامل. النسخة دي مجانية — مفيش خصم كريدت — وتقدر تعيد توليد التحليل مجانًا أول ما المزود يرجع.', 'If you build now the study comes out as a working framework version: every section has steps, templates and figures you fill in, and the financial sections are fully computed. It is free, no credit is taken, and you can regenerate the analysis free once the provider is back.'))}</p></div>`;
    }
  }
  async function regen() {
    if (!S.study) return;
    msg('cp-regen', esc(L('جارٍ إعادة توليد التحليل... قد يستغرق لحد دقيقة.', 'Regenerating the analysis... this can take up to a minute.')));
    try {
      const res = await api('/copilot/study/' + S.study.id + '/regenerate', { body: {} });
      if (!res || !res.study) throw new Error('failed');
      S.study = res.study;
      if (S.report && S.report.study && S.report.study.id === S.study.id) S.report.study = res.study;
      HEALTH = null;
      render();
    } catch (e) { msg('cp-regen', esc(errText(e)), 'var(--bad)'); }
  }

  function pageCopilot() {
    const u = state.user;
    if (!u) return `<div class="card"><h2>${esc(L('سجّل دخولك الأول', 'Log in first'))}</h2><a class="btn" href="#/login">${esc(L('دخول', 'Log in'))}</a></div>`;
    if (S.study) return studyView();
    return `
    <div class="toolbar"><h2>${esc(L('EDARA Copilot', 'EDARA Copilot'))}</h2><span class="badge gold">${esc(L('رصيدك', 'Credits'))}: ${esc(String(u.credits != null ? u.credits : 0))}</span></div>
    <p class="muted">${esc(L('اكتب فكرتك وأرقامك، والنظام يبني دراسة من 12 قسم: تحليل الفكرة، السوق، المنافسين، التكاليف، توقع 12 شهر، التدفقات النقدية، نقطة التعادل، SWOT، التسويق، التشغيل، المخاطر، وخطة 90 يومًا. الحسابات كلها بتتحسب فعليًا من أرقامك، والافتراضات قابلة للتعديل بعد البناء.', 'Write your idea and your numbers and get a 12-section study: idea, market, competitors, costs, 12-month forecast, cash flow, break-even, SWOT, marketing, operations, risks and a 90-day plan. Every figure is actually computed from your inputs, and the assumptions stay editable afterwards.'))}</p>
    <form class="card" id="cp-form" onsubmit="return CP.build(event)">
      <label>${esc(L('فكرة المشروع', 'Business idea'))} *</label>
      <textarea name="idea" rows="3" required placeholder="${esc(L('مثال: رحلات يومية من القاهرة للفيوم للعائلات', 'Example: daily family trips from Cairo to Fayoum'))}"></textarea>
      <div class="grid cols2">
        <div>${field('audience', L('الجمهور المستهدف', 'Target audience'), { ph: L('مثال: عائلات القاهرة', 'e.g. Cairo families') })}</div>
        <div>${field('city', L('المدينة / السوق', 'City / market'), { value: (u.city || '') })}</div>
        <div>${field('channel', L('قناة التسويق الأساسية', 'Main marketing channel'), { ph: L('فيسبوك، إنستجرام، واتساب…', 'Facebook, Instagram, WhatsApp…') })}</div>
        <div>${field('currency', L('العملة', 'Currency'), { value: cur() })}</div>
      </div>
      <h3 style="margin-top:18px">${esc(L('الأرقام الأساسية', 'Core numbers'))}</h3>
      <p class="muted" style="font-size:.82rem">${esc(L('أي رقم تكتبه هنا هو افتراض بتاعك، وليس بيانات سوق. عدّله في أي وقت والحسابات تتحدث.', 'Every number here is your own assumption, not market data. Change it any time and the model recomputes.'))}</p>
      <div class="grid cols2">
        <div>${field('capital', L('رأس المال المتاح', 'Available capital'), { type: 'number', step: 'any', min: 0 })}</div>
        <div>${field('price', L('متوسط سعر البيع للوحدة', 'Average sale price per unit'), { type: 'number', step: 'any', min: 0 })}</div>
        <div>${field('varCost', L('التكلفة المتغيرة للوحدة', 'Variable cost per unit'), { type: 'number', step: 'any', min: 0 })}</div>
        <div>${field('unitLabel', L('اسم الوحدة', 'Unit name'), { ph: L('رحلة، وجبة، خدمة…', 'trip, meal, service…') })}</div>
        <div>${field('units', L('عدد الوحدات المتوقع شهريًا في البداية', 'Expected units per month at start'), { type: 'number', step: 'any', min: 0 })}</div>
        <div>${field('growth', L('نمو المبيعات الشهري %', 'Monthly sales growth %'), { type: 'number', step: 'any', value: 5 })}</div>
      </div>
      <h3 style="margin-top:18px">${esc(L('التكاليف الثابتة شهريًا', 'Fixed costs per month'))}</h3>
      <div class="grid cols2">
        <div>${field('rent', L('إيجار / مساحة', 'Rent / space'), { type: 'number', step: 'any', min: 0 })}</div>
        <div>${field('salaries', L('رواتب / أجور', 'Salaries'), { type: 'number', step: 'any', min: 0 })}</div>
        <div>${field('marketing', L('تسويق', 'Marketing'), { type: 'number', step: 'any', min: 0 })}</div>
        <div>${field('other', L('مصاريف أخرى', 'Other costs'), { type: 'number', step: 'any', min: 0 })}</div>
      </div>
      <h3 style="margin-top:18px">${esc(L('التكاليف التأسيسية (مرة واحدة)', 'One-off setup costs'))}</h3>
      <div class="grid cols2">
        ${STARTUP_ROWS.map((r) => `<div>${field('su_' + r[0], state.lang === 'en' ? r[2] : r[1], { type: 'number', step: 'any', min: 0 })}</div>`).join('')}
      </div>
      <div id="cp-health"></div>
      <div id="cp-msg"></div>
      <button class="btn" type="submit" style="margin-top:16px">${esc(L('ابنِ الدراسة', 'Build the study'))}</button>
      <span class="muted" style="font-size:.8rem;margin-inline-start:10px">${esc(L('كريدت واحد عند تشغيل التحليل الذكي. نسخة إطار العمل مجانية ومفيش كريدت بتتخصم لو المزود وقع.', 'One credit when the AI analysis runs. The framework version is free and no credit is taken if the provider is down.'))}</span>
    </form>
    <p class="muted" style="font-size:.8rem;margin-top:12px">${esc(L('كل الأرقام في الدراسة تقديرات مبنية على مدخلاتك، وليست وعدًا بأرباح. أي رقم سوقي لازم تجيبه من مصدر بنفسك.', 'Every figure in the study is an estimate built on your inputs, not a promise of profit. Any market figure has to come from your own source.'))}</p>`;
  }

  function readForm(f) {
    const startupItems = STARTUP_ROWS.map((r) => ({ label: state.lang === 'en' ? r[2] : r[1], amount: n((f['su_' + r[0]] || {}).value) })).filter((x) => x.amount > 0);
    return {
      idea: f.idea.value.trim(), audience: f.audience.value.trim(), city: f.city.value.trim(),
      channel: f.channel.value.trim(), currency: f.currency.value.trim() || cur(),
      capital: n(f.capital.value), price: n(f.price.value), varCost: n(f.varCost.value),
      unitLabel: f.unitLabel.value.trim(), units: n(f.units.value), growth: n(f.growth.value),
      rent: n(f.rent.value), salaries: n(f.salaries.value), marketing: n(f.marketing.value), other: n(f.other.value),
      startupItems,
    };
  }

  async function build(ev) {
    ev.preventDefault();
    const f = ev.target;
    const input = readForm(f);
    if (!input.idea) { msg('cp-msg', esc(L('اكتب فكرة المشروع.', 'Write the idea.')), 'var(--bad)'); return false; }
    msg('cp-msg', esc(L('جارٍ بناء الدراسة... قد يستغرق من 20 إلى 60 ثانية.', 'Building the study... this can take 20-60 seconds.')));
    try {
      const res = await api('/copilot/study', { body: { input, lang: state.lang === 'en' ? 'en' : 'ar' } });
      if (!res || !res.study) throw new Error('failed');
      S.study = res.study; S.editing = {};
      try { const u = await api('/auth/me'); if (u && u.id) state.user = u; } catch (e) {}
      location.hash = '#/copilot';
      render();
    } catch (e) { msg('cp-msg', esc(errText(e)), 'var(--bad)'); }
    return false;
  }

  // ---------- study view ----------
  function assumptionsPanel(study) {
    const i = study.inputs || {};
    const c = study.currency || cur();
    const row = (k, label, val, step) => `<div><label>${esc(label)}</label><input data-cp="${k}" type="number" step="${step || 'any'}" min="0" value="${esc(val)}" oninput="CP.recalcSoon()"></div>`;
    return `<div class="card" id="cp-assume">
      <h3>${esc(L('الافتراضات — عدّل أي رقم والحسابات تتحدث فورًا', 'Assumptions — change any number and the model recomputes'))}</h3>
      <div class="grid cols3">
        ${row('price', L('سعر البيع', 'Sale price'), i.price)}
        ${row('varCost', L('التكلفة المتغيرة', 'Variable cost'), i.varCost)}
        ${row('units', L('وحدات / شهر', 'Units / month'), i.units)}
        ${row('growth', L('نمو شهري %', 'Growth % / month'), i.growth)}
        ${row('capital', L('رأس المال', 'Capital'), i.capital)}
        ${row('rent', L('إيجار', 'Rent'), (i.fixed || {}).rent)}
        ${row('salaries', L('رواتب', 'Salaries'), (i.fixed || {}).salaries)}
        ${row('marketing', L('تسويق', 'Marketing'), (i.fixed || {}).marketing)}
        ${row('other', L('أخرى', 'Other'), (i.fixed || {}).other)}
      </div>
      <div id="cp-recalc" class="muted" style="font-size:.8rem;margin-top:8px"></div>
      <p class="muted" style="font-size:.78rem">${esc(L('التكاليف التأسيسية محفوظة من البناء الأول: ', 'Setup costs kept from the first build: ') + m((study.model || {}).startupTotal, c))}</p>
    </div>`;
  }

  function studyView() {
    const s = S.study;
    const model = s.model || {};
    const c = s.currency || cur();
    const sections = s.sections || [];
    return `
    <div class="toolbar">
      <h2 style="margin:0">${esc(s.title || '')}</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <span class="badge${s.engine === 'ai' ? '' : ' gold'}">${s.engine === 'ai' ? esc(L('ذكاء اصطناعي + نموذج مالي', 'AI + financial model')) : esc(L('نسخة إطار عمل + نموذج مالي', 'Framework version + financial model'))}</span>
        <a class="btn ghost sm" href="#/studies">${esc(L('دراساتي', 'My studies'))}</a>
        <button class="btn ghost sm" onclick="CP.newStudy()">${esc(L('دراسة جديدة', 'New study'))}</button>
      </div>
    </div>
    ${s.engine === 'ai' ? '' : `<div class="card warn" style="border-color:#8a6a1f;margin:10px 0">
      <b>${esc(L('نسخة إطار عمل — التحليل الذكي غير مشمول في النسخة دي.', 'Framework version — the AI analysis is not part of this copy.'))}</b>
      <p style="margin:6px 0 6px">${esc(L('كل قسم كيفي فيه خطوات وقوالب وأرقام تحسبها بنفسك، والأقسام المالية (4 إلى 7) محسوبة بالكامل من أرقامك. النسخة دي مجانية ومفيش كريدت اتخصم عليها، وتقدر تعيد توليد التحليل مجانًا أول ما المزود يرجع.', 'Every qualitative section carries steps, templates and figures for you to fill in, and the financial sections (4 to 7) are fully computed from your numbers. This copy is free, no credit was taken, and you can regenerate the analysis free once the provider is back.'))}</p>
      <button class="btn sm" onclick="CP.regen()">${esc(L('إعادة توليد التحليل (مجانًا)', 'Regenerate the analysis (free)'))}</button>
      <div id="cp-regen" class="muted" style="font-size:.8rem;margin-top:8px"></div>
    </div>`}
    ${kpis(model, c)}
    ${warningsHTML(model)}
    ${assumptionsPanel(s)}
    <div class="card" style="margin-top:14px">
      <h3>${esc(L('الإيراد والتكلفة شهريًا', 'Monthly revenue and cost'))}</h3>
      ${svgRevenue(model, c)}
      <h3 style="margin-top:18px">${esc(L('الرصيد النقدي', 'Cash balance'))}</h3>
      ${svgCash(model, c)}
    </div>
    <div class="card" style="margin-top:14px">
      <h3>${esc(L('تحليل الحساسية — صافي السنة الأولى', 'Sensitivity — year-1 net'))}</h3>
      ${tableHTML({ headers: [L('السيناريو', 'Scenario'), L('صافي السنة', 'Year-1 net')], rows: (model.sensitivity || []).map((x) => [state.lang === 'en' ? x.en : x.ar, m(x.net, c)]) })}
    </div>
    <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn" onclick="CP.save()">${esc(L('حفظ التعديلات', 'Save changes'))}</button>
      <a class="btn blue" href="#/report/${s.id}">${esc(L('التقرير و PDF', 'Report and PDF'))}</a>
      <button class="btn ghost" onclick="CP.toProject()">${esc(L('أضف لمشاريعي', 'Add to my projects'))}</button>
      <button class="btn ghost" onclick="CP.del()">${esc(L('أرشفة', 'Archive'))}</button>
    </div>
    <div id="cp-save"></div>
    <div style="margin-top:18px">
      ${sections.map((sec, idx) => `
        <div class="card sec" style="margin-bottom:12px">
          <div class="toolbar"><h3 style="margin:0">${esc(sec.heading || '')}</h3>
            <button class="btn ghost sm no-print" onclick="CP.toggleEdit(${idx})">${esc(L('تعديل', 'Edit'))}</button></div>
          <div id="cp-sec-${idx}">
            ${sec.text ? richText(sec.text) : ''}
            ${sec.points ? `<ul>${sec.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
            ${sec.table ? tableHTML(sec.table) : ''}
            ${sec.chart === 'revenue' ? svgRevenue(model, c) : ''}
            ${sec.chart === 'cash' ? svgCash(model, c) : ''}
            ${sec.source === 'template' ? `<p class="muted" style="font-size:.78rem">${esc(L('إطار عمل: الأرقام السوقية لازم تجيبها من مصدر بنفسك.', 'Framework: market figures must come from your own source.'))}</p>` : ''}
          </div>
          <div id="cp-edit-${idx}" style="display:none">
            <textarea rows="6" style="width:100%">${esc(sec.text || '')}</textarea>
            <button class="btn sm" style="margin-top:8px" onclick="CP.applyEdit(${idx})">${esc(L('تم', 'Done'))}</button>
          </div>
        </div>`).join('')}
    </div>
    <p class="muted" style="font-size:.8rem;margin-top:14px">${esc(L('الدراسة تقديرية ومبنية على افتراضاتك. راجع الأرقام السوقية بنفسك قبل أي قرار أو تمويل.', 'This study is an estimate built on your assumptions. Verify market figures yourself before any decision or funding.'))}</p>`;
  }

  function toggleEdit(idx) {
    const box = document.getElementById('cp-edit-' + idx);
    if (!box) return;
    box.style.display = box.style.display === 'none' ? '' : 'none';
  }
  function applyEdit(idx) {
    const box = document.getElementById('cp-edit-' + idx);
    const ta = box.querySelector('textarea');
    if (!S.study || !S.study.sections[idx]) return;
    S.study.sections[idx].text = ta.value;
    S.editing[idx] = true;
    render();
  }

  function recalcSoon() {
    clearTimeout(S.timer);
    S.timer = setTimeout(recalc, 700);
  }
  async function recalc() {
    if (!S.study) return;
    const box = document.getElementById('cp-assume');
    if (!box) return;
    const active = document.activeElement && document.activeElement.getAttribute ? document.activeElement.getAttribute('data-cp') : null;
    const inputs = {};
    box.querySelectorAll('input[data-cp]').forEach((el) => { inputs[el.getAttribute('data-cp')] = n(el.value); });
    const note = document.getElementById('cp-recalc');
    if (note) note.textContent = L('جارٍ إعادة الحساب...', 'Recomputing...');
    try {
      const res = await api('/copilot/study/' + S.study.id + '/recalc', { body: { inputs } });
      if (res && res.model) {
        S.study.inputs = res.inputs; S.study.model = res.model; S.study.sections = res.sections;
        render();
        if (active) {
          const again = document.querySelector('input[data-cp="' + active + '"]');
          if (again) { again.focus(); try { again.setSelectionRange(again.value.length, again.value.length); } catch (e) {} }
        }
      }
    } catch (e) { if (note) note.textContent = errText(e); }
  }

  async function save() {
    if (!S.study) return;
    try {
      const res = await api('/copilot/study/' + S.study.id, { method: 'PUT', body: { title: S.study.title, sections: S.study.sections } });
      if (res && res.ok) { S.study = res.study; msg('cp-save', esc(L('اتحفظت التعديلات.', 'Changes saved.')), 'var(--ok)'); }
    } catch (e) { msg('cp-save', esc(errText(e)), 'var(--bad)'); }
  }
  async function toProject() {
    if (!S.study) return;
    try {
      const res = await api('/copilot/study/' + S.study.id + '/to-project', { body: {} });
      if (res && res.ok) {
        msg('cp-save', esc(res.already ? L('الدراسة مربوطة بمشروعك بالفعل. ', 'This study is already in your projects. ') : L('اتضافت لمشاريعي. ', 'Added to your projects. ')) +
          `<a href="#/projects" style="color:inherit;text-decoration:underline">${esc(L('افتح مشاريعي', 'Open my projects'))}</a>`, 'var(--ok)');
      }
    } catch (e) { msg('cp-save', esc(errText(e)), 'var(--bad)'); }
  }

  async function del() {
    if (!S.study) return;
    if (!confirm(L('أرشفة الدراسة؟', 'Archive this study?'))) return;
    try { await api('/copilot/study/' + S.study.id, { method: 'DELETE' }); S.study = null; location.hash = '#/studies'; render(); }
    catch (e) { msg('cp-save', esc(errText(e)), 'var(--bad)'); }
  }

  // ---------- my studies ----------
  async function pageStudies() {
    if (!state.user) return `<div class="card"><h2>${esc(L('سجّل دخولك الأول', 'Log in first'))}</h2></div>`;
    let rows = [];
    try { const res = await api('/copilot/studies'); rows = (res && res.studies) || []; } catch (e) { rows = []; }
    S.list = rows;
    const cmp = `<div class="card" id="cp-compare" style="margin-top:14px;display:none"></div>`;
    const cards = rows.map((r) => `<div class="st-card">
      <div class="st-top"><input type="checkbox" class="cp-cmp" value="${r.id}" aria-label="${esc(L('اختر للمقارنة', 'Select to compare'))}">
        <a href="#/copilot" onclick="CP.open(${r.id});return false" class="st-title">${esc(r.title || '')}</a></div>
      <div class="st-meta">${esc((r.updated_at || '').slice(0, 16))} · ${r.engine === 'ai' ? 'AI' : esc(L('إطار عمل', 'Framework'))}</div>
      <div class="st-nums">
        <div><span>${esc(L('إيراد سنة 1', 'Year-1 revenue'))}</span><b>${r.year1_revenue == null ? '—' : m(r.year1_revenue, r.currency)}</b></div>
        <div><span>${esc(L('صافي سنة 1', 'Year-1 net'))}</span><b>${r.year1_net == null ? '—' : m(r.year1_net, r.currency)}</b></div>
        <div><span>${esc(L('التعادل', 'Break-even'))}</span><b>${r.breakeven_units == null ? '—' : Number(r.breakeven_units).toLocaleString('en')}</b></div>
      </div>
      <a class="btn ghost sm" href="#/report/${r.id}">${esc(L('تقرير', 'Report'))}</a>
    </div>`).join('');
    return `
    <div class="toolbar"><h2>${esc(L('دراساتي', 'My studies'))}</h2><a class="btn sm" href="#/copilot">${esc(L('دراسة جديدة', 'New study'))}</a></div>
    ${rows.length ? `<div class="only-mobile studies-cards">${cards}</div>
    <div class="card only-desktop"><div class="tbl-wrap"><table class="fin"><thead><tr>
      <th></th><th>${esc(L('الدراسة', 'Study'))}</th><th>${esc(L('إيراد سنة 1', 'Year-1 revenue'))}</th><th>${esc(L('صافي سنة 1', 'Year-1 net'))}</th><th>${esc(L('التعادل', 'Break-even'))}</th><th>${esc(L('المحرك', 'Engine'))}</th><th></th></tr></thead><tbody>
      ${rows.map((r) => `<tr>
        <td><input type="checkbox" class="cp-cmp" value="${r.id}"></td>
        <td class="lead"><a href="#/copilot" onclick="CP.open(${r.id});return false" style="color:inherit">${esc(r.title || '')}</a><div class="muted" style="font-size:.75rem">${esc((r.updated_at || '').slice(0, 16))}</div></td>
        <td>${r.year1_revenue == null ? '—' : m(r.year1_revenue, r.currency)}</td>
        <td>${r.year1_net == null ? '—' : m(r.year1_net, r.currency)}</td>
        <td>${r.breakeven_units == null ? '—' : Number(r.breakeven_units).toLocaleString('en')}</td>
        <td>${r.engine === 'ai' ? 'AI' : esc(L('إطار عمل', 'Framework'))}</td>
        <td><a class="btn ghost sm" href="#/report/${r.id}">${esc(L('تقرير', 'Report'))}</a></td>
      </tr>`).join('')}
      </tbody></table></div>
      <button class="btn ghost sm" style="margin-top:12px" onclick="CP.compare()">${esc(L('قارن المحدد', 'Compare selected'))}</button>
    </div>
    <div class="only-mobile" style="margin-top:12px"><button class="btn ghost sm" onclick="CP.compare()">${esc(L('قارن المحدد', 'Compare selected'))}</button></div>` : `<div class="card"><p class="muted">${esc(L('لا دراسات بعد. ابدأ بدراسة من Copilot.', 'No studies yet. Start one in Copilot.'))}</p><a class="btn" href="#/copilot">${esc(L('ابدأ', 'Start'))}</a></div>`}
    ${cmp}`;
  }

  async function openStudy(id) {
    try {
      const res = await api('/copilot/study/' + id);
      if (res && res.study) { S.study = res.study; location.hash = '#/copilot'; render(); }
    } catch (e) { alert(errText(e)); }
  }

  async function compare() {
    const ids = Array.from(document.querySelectorAll('.cp-cmp:checked')).map((x) => Number(x.value)).slice(0, 4);
    const box = document.getElementById('cp-compare');
    if (!box) return;
    box.style.display = '';
    if (ids.length < 2) { box.innerHTML = `<p class="muted">${esc(L('اختار دراستين على الأقل.', 'Select at least two studies.'))}</p>`; return; }
    box.innerHTML = `<p class="muted">${esc(L('جارٍ المقارنة...', 'Comparing...'))}</p>`;
    try {
      const res = await api('/copilot/compare?ids=' + ids.join(','));
      const st = (res && res.studies) || [];
      if (st.length < 2) { box.innerHTML = `<p class="muted">${esc(L('مش لاقي دراستين للمقارنة.', 'Could not load two studies.'))}</p>`; return; }
      const c = st[0].currency || cur();
      const rowDefs = [
        [L('إيراد سنة 1', 'Year-1 revenue'), (s) => m((s.model.year1 || {}).revenue, s.currency)],
        [L('صافي سنة 1', 'Year-1 net'), (s) => m((s.model.year1 || {}).net, s.currency)],
        [L('هامش الوحدة', 'Unit margin'), (s) => pct((s.model || {}).marginPct)],
        [L('نقطة التعادل (وحدات)', 'Break-even units'), (s) => ((s.model.breakeven || {}).units == null ? '—' : Number(s.model.breakeven.units).toLocaleString('en'))],
        [L('التكاليف التأسيسية', 'Setup cost'), (s) => m((s.model || {}).startupTotal, s.currency)],
        [L('تكاليف ثابتة شهريًا', 'Fixed per month'), (s) => m((s.model || {}).fixedTotal, s.currency)],
        [L('رأس المال', 'Capital'), (s) => m((s.inputs || {}).capital, s.currency)],
      ];
      box.innerHTML = `<h3>${esc(L('مقارنة الدراسات', 'Study comparison'))}</h3>
        <div class="tbl-wrap"><table class="fin"><thead><tr><th></th>${st.map((s) => `<th>${esc((s.title || '').slice(0, 40))}</th>`).join('')}</tr></thead>
        <tbody>${rowDefs.map((r) => `<tr><td class="lead">${esc(r[0])}</td>${st.map((s) => `<td>${esc(r[1](s))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="muted" style="font-size:.78rem;margin-top:8px">${esc(L('المقارنة على الأرقام المحفوظة في كل دراسة.', 'Comparison uses the numbers saved in each study.'))}</p>`;
    } catch (e) { box.innerHTML = `<p class="muted" style="color:var(--bad)">${esc(errText(e))}</p>`; }
  }

  // ---------- report (paid PDF) ----------
  const REPORT_CSS = `
  body.report-mode { background:#eef1f6; }
  body.report-mode main { max-width: 940px; }
  .sheet { background:#fff; color:#12203c; border-radius:10px; padding:34px 38px; margin:0 auto 18px; box-shadow:0 8px 30px rgba(0,0,0,.18); }
  .sheet h1,.sheet h2,.sheet h3,.sheet h4 { color:#0a1f44; }
  .sheet h1 { font-size:1.7rem; margin-bottom:6px; }
  .sheet h2 { font-size:1.15rem; margin:20px 0 8px; padding-bottom:6px; border-bottom:2px solid #d9ab43; }
  .sheet h3 { font-size:1rem; }
  .sheet p, .sheet li { color:#33415c; font-size:.95rem; line-height:1.75; }
  .sheet.cover { text-align:center; padding:60px 20px; }
  .sheet.cover .logo { font-weight:800; letter-spacing:3px; color:#d9ab43; }
  .sheet.cover h1 { font-size:2rem; margin:18px 0 6px; }
  .sheet.cover .sub { color:#5b6b86; }
  .sheet.cover .meta { margin-top:28px; font-size:.9rem; color:#5b6b86; }
  .sheet .kpi { background:#f4f6fa; border:1px solid #dde3ee; border-radius:10px; padding:12px; }
  .sheet .kpi .k-l { color:#5b6b86; font-size:.78rem; }
  .sheet .kpi .k-v { color:#0a1f44; font-weight:800; font-size:1.05rem; }
  .sheet .chart { width:100%; height:auto; background:#f8fafc; border:1px solid #e3e8f1; border-radius:10px; margin:8px 0; }
  .sheet .chart text { fill:#5b6b86; }
  .legend { display:flex; gap:16px; flex-wrap:wrap; font-size:.8rem; color:#5b6b86; margin:6px 0 2px; align-items:center; }
  .legend i { display:inline-block; width:10px; height:10px; border-radius:2px; margin-inline-end:6px; vertical-align:middle; }
  .sheet .chart line { stroke:#c9d3e3; }
  body.report-mode #app > .toolbar h2 { color:#0a1f44; }
  body.report-mode #app > .toolbar .btn.ghost { color:#0a1f44; border-color:#c9d3e3; }
  .sheet .warn { background:#fff8e6; border:1px solid #e8cf8a; }
  .sheet .tbl-wrap { margin:10px 0; }
  .sheet table.fin th { background:#0a1f44; color:#fff; }
  .sheet table.fin td { color:#33415c; border-bottom:1px solid #e3e8f1; }
  .sheet table.fin td.lead { color:#0a1f44; }
  .sheet .kpi { background:#f4f6fa; border:1px solid #dde3ee; }
  .sheet .kpi .k-l { color:#5b6b86; }
  .sheet .kpi .k-v { color:#0a1f44; }
  @media print {
    body.report-mode { background:#fff; }
    #topbar, #footer, #bottom-bar, #pa-btn, #pa-panel, .no-print, .skip { display:none !important; }
    main { max-width:none !important; padding:0 !important; margin:0 !important; }
    .sheet { box-shadow:none; border-radius:0; padding:0; margin:0; }
    .sheet.cover { page-break-after: always; }
    .sheet + .sheet { border-top:1px solid #e3e8f1; margin-top:14px; padding-top:10px; }
    .sheet.cover + .sheet { border-top:0; margin-top:0; padding-top:0; }
    .sheet h2 { page-break-after: avoid; break-after: avoid; }
    .sheet h3 { page-break-after: avoid; break-after: avoid; }
    .sheet p { orphans:2; widows:2; }
    .tbl-wrap { overflow: visible !important; }
    table.fin { page-break-inside: auto; font-size: 8.4pt; }
    table.fin th, table.fin td { padding: 3.5px 4px; }
    table.fin tr { page-break-inside: avoid; }
    .sheet.cover { min-height: 258mm; display: flex; flex-direction: column; justify-content: center; padding: 0; }
    .sheet .chart { page-break-inside: avoid; }
    svg.chart { max-height: 78mm; }
    @page { size: A4; margin: 14mm; }
  }`;

  function injectReportCss(on) {
    const id = 'cp-report-css';
    let el = document.getElementById(id);
    if (on) {
      document.body.classList.add('report-mode');
      if (!el) { el = document.createElement('style'); el.id = id; el.textContent = REPORT_CSS; document.head.appendChild(el); }
    } else {
      document.body.classList.remove('report-mode');
      if (el) el.remove();
    }
  }

  async function pageReport(id) {
    if (!state.user) return `<div class="card"><h2>${esc(L('سجّل دخولك الأول', 'Log in first'))}</h2></div>`;
    let data;
    try { data = await api('/copilot/report/' + id); }
    catch (e) { return `<div class="card"><p class="muted">${esc(errText(e))}</p><a class="btn ghost" href="#/studies">${esc(L('دراساتي', 'My studies'))}</a></div>`; }
    S.report = data; S.entitled = !!data.entitled;
    injectReportCss(true);
    const s = data.study || {};
    const model = s.model || {};
    const c = s.currency || cur();
    const sections = s.sections || [];
    const price = (data.one_off || {}).amount || 149;
    const today = new Date().toISOString().slice(0, 10);

    const cover = `<section class="sheet cover">
      <div class="logo" dir="ltr">EDARA | إدارة</div>
      <h1>${esc(s.title || L('دراسة مشروع', 'Business study'))}</h1>
      <div class="sub" dir="ltr">${esc(L('Think. Plan. Manage. Launch.', 'Think. Plan. Manage. Launch.'))}</div>
      <div class="meta">
        ${esc(L('صاحب المشروع: ', 'Prepared for: '))}${esc((s.inputs || {}).owner || (state.user && state.user.name) || '')}<br>
        ${esc(L('السوق: ', 'Market: '))}${esc([(s.inputs || {}).city, (s.inputs || {}).market].filter(Boolean).join(' / ') || '—')}<br>
        ${esc(L('تاريخ التقرير: ', 'Report date: '))}${esc(today)}
      </div>
      ${S.report && S.report.framework ? `<p class="muted" style="margin-top:22px;color:#8a6a1f">${esc(L('نسخة إطار عمل: التحليل الذكي غير مشمول — الأقسام المالية محسوبة بالكامل.', 'Framework version: AI analysis not included — the financial sections are fully computed.'))}</p>` : ''}
      ${S.entitled ? '' : `<p class="muted" style="margin-top:26px;color:#b7791f">${esc(L('نسخة معاينة — التقرير الكامل بعد تأكيد الدفع.', 'Preview copy — the full report unlocks after payment is confirmed.'))}</p>`}
    </section>`;

    const summary = `<section class="sheet summary">
      <h1>${esc(L('الملخص التنفيذي', 'Executive summary'))}</h1>
      <p>${esc((s.inputs || {}).idea || '')}</p>
      ${kpis(model, c)}
      ${warningsHTML(model)}
      ${model.year1 ? `<p>${esc(L('على افتراضاتك الحالية: إيراد السنة الأولى ', 'On your current assumptions: year-one revenue ') + m(model.year1.revenue, c) + L(' وصافي ربح ', ' and net profit ') + m(model.year1.net, c) + L('. نقطة التعادل الشهرية ', '. Monthly break-even ') + ((model.breakeven || {}).units == null ? '—' : Number(model.breakeven.units).toLocaleString('en')) + L(' وحدة.', ' units.'))}</p>` : ''}
    </section>`;

    const body = sections.map((sec) => `<section class="sheet">
      <h2>${esc(sec.heading || '')}</h2>
      ${sec.text ? richText(sec.text) : ''}
      ${sec.points ? `<ul>${sec.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
      ${sec.table ? tableHTML(sec.table) : ''}
      ${sec.chart === 'revenue' ? svgRevenue(model, c) : ''}
      ${sec.chart === 'cash' ? svgCash(model, c) : ''}
    </section>`).join('');

    const footer = `<section class="sheet"><p class="muted" style="font-size:.8rem">${esc(L('أُنشئ هذا التقرير داخل منصة EDARA | إدارة. كل الأرقام المالية محسوبة من مدخلات صاحب المشروع وافتراضاته المعلنة، وليست وعدًا بأرباح أو نصيحة مالية. الأرقام السوقية يجب التحقق منها من مصدر مستقل.', 'Produced inside EDARA. All financial figures are computed from the founder\'s own inputs and stated assumptions; they are not a profit promise or financial advice. Market figures must be verified against an independent source.'))}</p></section>`;

    const paywall = S.entitled ? '' : `<div class="card no-print" style="margin-bottom:16px;border-color:var(--gold)">
      <h3>${esc(L('التقرير الكامل بملف PDF احترافي', 'The full report as a professional PDF'))}</h3>
      <p class="muted">${esc(L('المعاينة تعرض أول قسمين وملخص الأرقام. التصدير الكامل (12 قسم + الجداول + الرسوم + الغلاف) متاح لمشتركي بلس/أساسي، أو بشراء تقرير واحد.', 'The preview shows the first two sections and the figures summary. The full export (12 sections, tables, charts and cover) is included in Basic/Plus, or as a one-off purchase.'))}</p>
      <p><b>${esc(L('سعر التقرير الواحد: ', 'One-off report price: '))}${esc(m(price, 'EGP'))}</b></p>
      <button class="btn" onclick="CP.buyReport()">${esc(L('اطلب التقرير (دفع يدوي)', 'Request the report (manual payment)'))}</button>
      <a class="btn ghost" href="#/pricing">${esc(L('أو اشترك', 'Or subscribe'))}</a>
      <div id="cp-buy"></div>
    </div>`;

    const fw = S.report && S.report.framework
      ? `<div class="card warn no-print" style="border-color:#8a6a1f;margin-bottom:14px">
          <b>${esc(L('التقرير ده نسخة إطار عمل.', 'This report is a framework version.'))}</b>
          <p style="margin:6px 0">${esc(L('مزود التحليل الذكي لم يكن متاحًا وقت البناء، فالأقسام الكيفية مكتوبة كخطوات وقوالب تنفذها بنفسك، والأرقام المالية محسوبة بالكامل. مفيش كريدت اتخصم على النسخة دي.', 'The AI provider was unavailable at build time, so the qualitative sections are written as steps and templates you run yourself, and every financial figure is computed. No credit was taken for this copy.'))}</p>
          ${S.report.can_regenerate ? `<button class="btn sm" onclick="CP.regen()">${esc(L('إعادة توليد التحليل (مجانًا) وتحديث التقرير', 'Regenerate the analysis (free) and update the report'))}</button><div id="cp-regen" class="muted" style="font-size:.8rem;margin-top:8px"></div>` : ''}
        </div>`
      : '';
    return `${fw}${paywall}
    <div class="toolbar no-print" style="margin-bottom:12px">
      <h2 style="margin:0">${esc(L('التقرير', 'Report'))}</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${S.entitled ? `<button class="btn gold" id="cp-dl-btn" onclick="CP.downloadPdf()">${esc(L('تحميل PDF', 'Download PDF'))}</button><button class="btn ghost" id="cp-print-btn" onclick="CP.printReport()">${esc(L('طباعة', 'Print'))}</button>` : ''}
        <a class="btn ghost" href="#/copilot" onclick="CP.backToStudy();return false">${esc(L('رجوع للدراسة', 'Back to study'))}</a>
      </div>
    </div>
    <div id="cp-report">${cover}${summary}${body}${footer}</div>`;
  }

  // Download PDF: builds the real vector report in the browser with pdf-lib and
  // downloads it as a file, so it works on a phone without the print dialog.
  let pdfLibs = null;
  function loadScript(src) {
    return new Promise((res, rej) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = () => res();
      el.onerror = () => rej(new Error('script ' + src));
      document.head.appendChild(el);
    });
  }
  function ensurePdfLibs() {
    if (window.EDARA_PDF) return Promise.resolve();
    if (!pdfLibs) {
      pdfLibs = loadScript('/vendor/pdf-lib.min.js')
        .then(() => loadScript('/vendor/fontkit.umd.js'))
        .then(() => loadScript('/vendor/shaper.js'))
        .then(() => loadScript('/vendor/amiri.js'))
        .then(() => loadScript('/js/20-pdf.js?v=1'))
        .catch((e) => { pdfLibs = null; throw e; });
    }
    return pdfLibs;
  }
  let exporting = false;
  async function downloadPdf() {
    const rep = S.report;
    if (!rep || !rep.study || exporting) return;
    const btn = document.getElementById('cp-dl-btn');
    const label = btn ? btn.textContent : '';
    exporting = true;
    if (btn) { btn.disabled = true; btn.textContent = L('جارٍ تجهيز الملف…', 'Preparing the file…'); }
    try {
      await ensurePdfLibs();
      let owner = '';
      try {
        const u = (typeof state !== 'undefined' && state && state.user) || null;
        owner = (u && (u.name || u.full_name)) || '';
        if (!owner) { const me = await api('/auth/me'); owner = (me && (me.name || me.full_name)) || ''; }
      } catch (e) { owner = ''; }
      const bytes = await window.EDARA_PDF.buildReportPdf(rep.study, { ownerName: owner });
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'EDARA-report-' + rep.study.id + '.pdf';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 6000);
    } catch (e) {
      alert(L('تعذر تجهيز الملف. استخدم زر الطباعة كبديل.', 'Could not build the file. Use the print button instead.'));
    } finally {
      exporting = false;
      if (btn) { btn.disabled = false; btn.textContent = label; }
    }
  }

  // Print / save as PDF. window.print() opens the browser's own print dialog,
  // which blocks the page until it is closed, so hand off only after the click
  // has painted and never let a second click open a second dialog.
  let printing = false;
  function printReport() {
    if (printing) return;
    printing = true;
    const btn = document.getElementById('cp-print-btn');
    const restore = () => {
      printing = false;
      if (!btn) return;
      btn.disabled = false;
      if (btn.getAttribute('data-label')) btn.textContent = btn.getAttribute('data-label');
    };
    if (btn) {
      btn.setAttribute('data-label', btn.textContent);
      btn.disabled = true;
      btn.textContent = L('جارٍ تجهيز الطباعة…', 'Preparing print…');
    }
    window.addEventListener('afterprint', restore, { once: true });
    requestAnimationFrame(() => setTimeout(() => {
      try {
        window.print();
      } catch (e) {
        restore();
        alert(L('المتصفح ده مانع الطباعة من الصفحة. افتح الرابط في Chrome أو Safari واطبع من قائمة المتصفح (مشاركة ثم طباعة).', 'This browser blocks printing from the page. Open the link in Chrome or Safari and print from the browser menu (Share, then Print).'));
        return;
      }
      setTimeout(restore, 1200);
    }, 60));
  }

  async function buyReport() {
    if (!S.report || !S.report.study) return;
    msg('cp-buy', esc(L('جارٍ إنشاء طلب الدفع...', 'Creating the payment request...')));
    try {
      const res = await api('/copilot/report/' + S.report.study.id + '/unlock', { body: {} });
      if (res && res.ok && res.already) { msg('cp-buy', esc(L('التقرير مفتوح بالفعل. أعد تحميل الصفحة.', 'Already unlocked. Reload the page.')), 'var(--ok)'); return; }
      msg('cp-buy', `${esc(L('تم إنشاء طلب دفع رقم ', 'Payment request created: #'))}${esc(String(res.payment_id))} — ${esc(L('الحالة: قيد المراجعة. مش هيتفتح التقرير غير بعد تأكيد التحويل من الإدارة.', 'Status: pending review. The report unlocks only after the transfer is confirmed by the admin.'))}<br><span style="font-size:.8rem">${esc(String(res.instructions || '').slice(0, 300))}</span>`, 'var(--gold)');
    } catch (e) { msg('cp-buy', esc(errText(e)), 'var(--bad)'); }
  }

  function backToStudy() {
    if (S.study) { location.hash = '#/copilot'; render(); }
    else { location.hash = '#/studies'; render(); }
  }

  // ---------- wiring ----------
  window.CP = { build, recalc, recalcSoon, save, toProject, del, open: openStudy, compare, toggleEdit, applyEdit, buyReport, backToStudy, regen, printReport, downloadPdf, health: () => loadHealth(true), newStudy: () => { S.study = null; render(); }, state: S };

  routes['copilot'] = () => pageCopilot();
  routes['studies'] = () => pageStudies();
  routes['report'] = (id) => pageReport(id);

  // nav entry
  try {
    const _rn = window.renderNav;
    if (typeof _rn === 'function') {
      window.renderNav = function () {
        _rn.apply(this, arguments);
        try {
          const nav = document.getElementById('nav');
          if (nav && state.user && !nav.querySelector('a[data-r="copilot"]')) {
            const a = document.createElement('a');
            a.href = '#/copilot'; a.setAttribute('data-r', 'copilot');
            a.innerHTML = '<i class="ni">🧭</i><span>' + (state.lang === 'en' ? 'Copilot' : 'Copilot') + '</span>';
            nav.insertBefore(a, nav.firstChild);
            const r = (location.hash.replace('#/', '').split('/')[0]) || 'home';
            if (['copilot', 'studies', 'report'].indexOf(r) !== -1) a.classList.add('active');
          }
        } catch (e) {}
      };
      try { window.renderNav(); } catch (e) {}
    }
  } catch (e) {}

  // report styles + body class follow the route
  try {
    window.addEventListener('hashchange', function () {
      const r = (location.hash.replace('#/', '').split('/')[0]) || 'home';
      if (r !== 'report') injectReportCss(false);
    });
    const _render = window.render;
    if (typeof _render === 'function') {
      window.render = async function () {
        const out = await _render.apply(this, arguments);
        try {
          const r = (location.hash.replace('#/', '').split('/')[0]) || 'home';
          injectReportCss(r === 'report');
          if (r === 'copilot' && !S.study && document.getElementById('cp-health')) {
            loadHealth().then(paintHealth);
          }
          if (['copilot', 'studies', 'report'].indexOf(r) !== -1) setTimeout(hintOverflow, 120);
        } catch (e) {}
        return out;
      };
    }
  } catch (e) {}

  // Copilot card on the EDARA AI hub
  try {
    if (typeof routes['ai'] === 'function') {
      const _ai = routes['ai'];
      routes['ai'] = async function () {
        const h = await _ai.apply(this, arguments);
        const card = `<div class="card" style="border-color:var(--gold)"><h3>🧭 ${L('Copilot — دراسة كاملة بضغطة', 'Copilot — a full study in one run')}</h3>
          <p>${L('فكرة + أرقامك → 12 قسم بدراسة مالية محسوبة فعليًا: توقع 12 شهر، تدفقات نقدية، نقطة تعادل، تحليل حساسية، وخطة 90 يوم. تعديل الافتراضات يعيد الحساب فورًا، والتقرير PDF جاهز للطباعة.', 'Idea + your numbers → 12 sections with a real computed model: 12-month forecast, cash flow, break-even, sensitivity and a 90-day plan. Edit assumptions to recompute instantly, and export a print-ready PDF.')}</p>
          <a class="btn" href="#/copilot">${L('افتح Copilot', 'Open Copilot')}</a></div>`;
        return h.replace('<div class="grid cols3" style="margin-top:16px">', card + '<div class="grid cols3" style="margin-top:16px">');
      };
    }
  } catch (e) {}
})();
