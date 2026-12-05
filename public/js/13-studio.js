// EDARA Phase 3: Marketing Studio + Document Generator (client pages, extend the router)
(function () {
  const L = (ar, en) => (state.lang === 'en' ? en : ar);
  const money = (n) => (typeof fmtMoney === 'function' ? fmtMoney(Number(n) || 0, (state.user && state.user.currency) || 'EGP') : (Number(n) || 0).toFixed(0));
  const S = { studio: null, doc: null, docTitle: '' };

  function note(t) { return `<p class="muted" style="font-size:.8rem;margin-top:10px">${esc(t)}</p>`; }
  function errText(e) {
    const d = (e && (e.detail || e.error)) || (e && e.message) || '';
    if (String(d).indexOf('no_credits') !== -1) return L('لا يوجد كريدت كافٍ.', 'Not enough credits.');
    if (String(d).indexOf('limit_reached') !== -1) return L('وصلت لحد الاستخدام اليومي في خطتك.', 'You reached your plan daily limit.');
    if (String(d).indexOf('advisor_setup_required') !== -1) return L('محرك الذكاء الاصطناعي غير مهيأ على السيرفر.', 'The AI engine is not configured.');
    return L('تعذر إتمام الطلب: ', 'Request failed: ') + String(d).slice(0, 120);
  }
  async function refreshUser() { try { const u = await api('/auth/me'); if (u && u.id) state.user = u; } catch (e) {} }

  // ---------- Marketing Studio ----------
  const MARKETING_MODES = [
    ['ad-copy', 'كاتب الإعلانات', 'Advertisement Copywriter'],
    ['social-content', 'مولّد محتوى السوشيال', 'Social Content'],
    ['content-calendar', 'تقويم المحتوى', 'Content Calendar'],
    ['customer-persona', 'شخصية العميل', 'Customer Persona'],
    ['sales-strategy', 'استراتيجية المبيعات', 'Sales Strategy'],
    ['competitor-analyzer', 'تحليل المنافسين', 'Competitor Analyzer'],
    ['growth-consultant', 'مستشار النمو', 'Growth Consultant'],
    ['swot', 'تحليل SWOT', 'SWOT'],
  ];

  function pageStudio() {
    let out = '';
    if (S.studio) {
      out = `<div class="card" style="margin-top:16px"><div class="toolbar"><h3 style="margin:0">${esc(S.studio.title)}</h3>
        <span class="badge">${S.studio.engine === 'ai' ? L('ذكاء اصطناعي', 'AI') : L('محرك محلي', 'Local engine')}</span></div>
        ${S.studio.sections.map((s, i) => `<h4>${esc(s.heading)}</h4><textarea rows="3" oninput="MKT.edit(${i}, this.value)">${esc(s.text || (s.points || []).join('\n') || '')}</textarea>`).join('')}
        <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn" onclick="MKT.save()">${esc(L('حفظ في المحفوظات', 'Save to archive'))}</button>
          <button class="btn ghost" onclick="MKT.exportDoc()">${esc(L('تصدير ملف', 'Export file'))}</button>
          <button class="btn ghost" onclick="MKT.printDoc()">${esc(L('طباعة / PDF', 'Print / PDF'))}</button>
          <button class="btn ghost" onclick="MKT.exportWord()">${esc(L('تصدير Word', 'Word export'))}</button>
        </div>
        <div id="mkt-msg" style="margin-top:10px"></div>
      </div>`;
    }
    return `
    <div class="toolbar"><h2>${esc(L('استوديو التسويق', 'Marketing Studio'))}</h2><a class="btn ghost sm" href="#/ai">← EDARA AI</a></div>
    <p class="muted">${esc(L('خطة حملة كاملة + أدوات تسويق جاهزة. كل توليد يستهلك كريدت واحد، والنتائج مسودات تراجعها قبل النشر.', 'A full campaign plan plus ready marketing tools. Each generation costs one credit, and results are drafts you review before publishing.'))}</p>
    <form class="card" id="mkt-form" onsubmit="return MKT.build(event)">
      <label>${esc(L('المنتج أو الخدمة', 'Product or service'))}</label><input name="product" required>
      <label>${esc(L('الجمهور المستهدف', 'Target audience'))}</label><input name="audience">
      <label>${esc(L('القناة الرئيسية', 'Main channel'))}</label><input name="channel">
      <label>${esc(L('الميزانية الشهرية', 'Monthly budget'))}</label><input name="budget" type="number" min="0" step="any">
      <label>${esc(L('هدف الحملة', 'Campaign goal'))}</label><input name="goal" placeholder="${esc(L('مثال: أول 20 استفسار', 'e.g. first 20 enquiries'))}">
      <div id="mkt-msg2"></div>
      <button class="btn" type="submit" style="margin-top:14px">${esc(L('ابنِ خطة الحملة', 'Build the campaign plan'))}</button>
    </form>
    ${out}
    <h2 class="section-title">${esc(L('أدوات التسويق', 'Marketing tools'))}</h2>
    <div class="grid cols3">${MARKETING_MODES.map(([code, ar, en]) => `<div class="card"><h3>${esc(L(ar, en))}</h3><a class="btn ghost sm" href="#/tool/${code}">${esc(L('افتح', 'Open'))}</a></div>`).join('')}</div>
    ${note(L('أدوات التسويق مولّدات مسودات. راجع كل نص قبل نشره، ومفيش أي أداة بتنشر أو ترسل نيابة عنك.', 'The marketing tools generate drafts. Review every text before publishing; nothing publishes or sends on your behalf.'))}`;
  }

  async function build(ev) {
    ev.preventDefault();
    const f = ev.target;
    const product = f.product.value.trim(), audience = f.audience.value.trim(), channel = f.channel.value.trim();
    const budget = f.budget.value, goal = f.goal.value.trim();
    const msg = document.getElementById('mkt-msg2');
    if (msg) msg.innerHTML = `<p class="muted">${esc(L('جارٍ البناء...', 'Building...'))}</p>`;
    try {
      const res = await api('/generate/tool/marketing-plan', { body: { input: { audience: audience || product, channel }, lang: state.lang === 'en' ? 'en' : 'ar' } });
      if (!res || !res.result) throw new Error((res && (res.error || res.detail)) || 'failed');
      const r = res.result;
      const extra = [
        { heading: L('المنتج والميزانية والهدف', 'Product, budget and goal'), text: L('المنتج: ', 'Product: ') + product + '\n' + L('الميزانية الشهرية: ', 'Monthly budget: ') + (budget ? money(budget) : L('غير محددة', 'not set')) + '\n' + L('هدف الحملة: ', 'Campaign goal: ') + (goal || L('غير محدد', 'not set')) },
      ];
      S.studio = { title: L('خطة تسويق: ', 'Marketing plan: ') + product.slice(0, 60), engine: r.engine, sections: extra.concat(r.sections || []) };
      await refreshUser();
      render();
    } catch (e) {
      if (msg) msg.innerHTML = `<p class="muted" style="color:var(--bad)">${esc(errText(e))}</p>`;
    }
    return false;
  }

  function studioDoc() {
    return { title: (S.studio && S.studio.title) || 'EDARA', sections: ((S.studio && S.studio.sections) || []).map((s) => ({ heading: s.heading, text: s.text || (s.points || []).join('\n') || '' })) };
  }

  // ---------- Document Generator ----------
  const DOC_TYPES = [
    ['performance', 'تقرير أداء', 'Performance report', 'data'],
    ['admin', 'تقرير إداري', 'Management report', 'data'],
    ['business-plan', 'خطة عمل', 'Business plan', 'tool:business-plan'],
    ['feasibility', 'دراسة جدوى أولية', 'Preliminary feasibility', 'tool:feasibility-study'],
    ['marketing', 'خطة تسويقية', 'Marketing plan', 'tool:marketing-plan'],
    ['proposal', 'عرض تجاري', 'Commercial proposal', 'tool:business-proposal'],
  ];

  function pageDocGen() {
    let out = '';
    if (S.doc) {
      out = `<div class="card" style="margin-top:16px"><div class="toolbar"><h3 style="margin:0">${esc(S.docTitle)}</h3>
        <span class="badge">${S.doc.engine === 'ai' ? L('ذكاء اصطناعي', 'AI') : L('بياناتك داخل المنصة', 'Your in-platform data')}</span></div>
        ${S.doc.sections.map((s, i) => `<h4>${esc(s.heading)}</h4><textarea rows="3" oninput="DOC.edit(${i}, this.value)">${esc(s.text || '')}</textarea>`).join('')}
        <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn ghost" onclick="DOC.exportDoc()">${esc(L('تصدير ملف', 'Export file'))}</button>
          <button class="btn ghost" onclick="DOC.printDoc()">${esc(L('طباعة / PDF', 'Print / PDF'))}</button>
          <button class="btn ghost" onclick="DOC.exportWord()">${esc(L('تصدير Word', 'Word export'))}</button>
        </div>
        <div id="doc-msg" style="margin-top:10px"></div>
      </div>`;
    }
    return `
    <div class="toolbar"><h2>${esc(L('مولّد المستندات', 'Document Generator'))}</h2><a class="btn ghost sm" href="#/documents">${esc(L('مستنداتي المحفوظة', 'Saved documents'))}</a></div>
    <p class="muted">${esc(L('تقرير أداء وتقرير إداري بيتولّدوا من بياناتك الفعلية داخل إدارة بدون كريدت. الخطط والدراسات والعروض بتتولّد بالذكاء الاصطناعي بكريدت واحد، والتصدير PDF عبر طباعة المتصفح.', 'Performance and management reports are built from your real data inside EDARA at no credit cost. Plans, studies and proposals use AI at one credit each; PDF export goes through the browser print dialog.'))}</p>
    <form class="card" id="docg-form" onsubmit="return DOC.build(event)">
      <label>${esc(L('نوع المستند', 'Document type'))}</label>
      <select name="type">${DOC_TYPES.map(([v, ar, en]) => `<option value="${v}">${esc(L(ar, en))}</option>`).join('')}</select>
      <label>${esc(L('العنوان', 'Title'))}</label><input name="title" placeholder="${esc(L('مثال: تقرير نوفمبر', 'e.g. November report'))}">
      <label>${esc(L('الفترة', 'Period'))}</label><input name="period" placeholder="${esc(L('مثال: نوفمبر 2026', 'e.g. November 2026'))}">
      <label>${esc(L('مُعد التقرير', 'Prepared by'))}</label><input name="author">
      <label>${esc(L('فكرة المشروع / الموضوع', 'Project idea or subject'))}</label><textarea name="subject" rows="2"></textarea>
      <label>${esc(L('ملاحظات أو مدخلات إضافية', 'Extra notes or inputs'))}</label><textarea name="notes" rows="2"></textarea>
      <div id="docg-msg"></div>
      <button class="btn" type="submit" style="margin-top:14px">${esc(L('أنشئ المستند', 'Create the document'))}</button>
    </form>
    ${out}
    ${note(L('المستندات مسودات تحتاج مراجعتك. عروض الأسعار والعقود الرسمية موجودة في صفحة المستندات المحفوظة بقوالب منفصلة.', 'Documents are drafts for your review. Formal quotations and contracts live in the saved documents page with their own templates.'))}`;
  }

  async function docBuild(ev) {
    ev.preventDefault();
    const f = ev.target;
    const type = f.type.value, title = f.title.value.trim(), period = f.period.value.trim();
    const author = f.author.value.trim() || ((state.user && state.user.name) || '');
    const subject = f.subject.value.trim(), notes = f.notes.value.trim();
    const msg = document.getElementById('docg-msg');
    const meta = DOC_TYPES.find((x) => x[0] === type) || DOC_TYPES[0];
    if (msg) msg.innerHTML = `<p class="muted">${esc(L('جارٍ الإنشاء...', 'Creating...'))}</p>`;
    try {
      let sections = [];
      let engine = 'local';
      if (meta[3] === 'data') {
        const [t, g, p, fin] = await Promise.all([
          api('/tasks').catch(() => ({ tasks: [] })),
          api('/goals').catch(() => ({ goals: [] })),
          api('/projects').catch(() => ({ projects: [] })),
          api('/finance').catch(() => ({ totals: {}, monthly: [] })),
        ]);
        const tasks = t.tasks || [], goals = g.goals || [], projects = p.projects || [];
        const tot = fin.totals || { revenue: 0, expenses: 0, net: 0 };
        const done = tasks.filter((x) => x.done), open = tasks.filter((x) => !x.done);
        const today = new Date().toISOString().slice(0, 10);
        const overdue = open.filter((x) => x.due_date && x.due_date < today);
        sections = [
          { heading: L('بيانات التقرير', 'Report details'), text: L('العنوان: ', 'Title: ') + (title || L('تقرير', 'Report')) + '\n' + L('الفترة: ', 'Period: ') + (period || '—') + '\n' + L('مُعد التقرير: ', 'Prepared by: ') + (author || '—') + '\n' + L('تاريخ الإصدار: ', 'Issued: ') + today },
          { heading: L('الملخص المالي', 'Financial summary'), text: L('الإيرادات: ', 'Revenue: ') + money(tot.revenue || 0) + '\n' + L('المصروفات: ', 'Expenses: ') + money(tot.expenses || 0) + '\n' + L('صافي الربح: ', 'Net profit: ') + money(tot.net || 0) + '\n' + L('ملاحظة: الأرقام من الإدخالات المسجلة داخل المنصة فقط.', 'Note: figures come only from entries recorded inside EDARA.') },
          { heading: L('المشاريع', 'Projects'), text: projects.length ? projects.slice(0, 15).map((x) => '• ' + x.title + ' — ' + (x.status || '')).join('\n') : L('لا توجد مشاريع مسجلة.', 'No projects recorded.') },
          { heading: L('المهام', 'Tasks'), text: L('مكتملة: ', 'Completed: ') + done.length + '\n' + L('مفتوحة: ', 'Open: ') + open.length + '\n' + L('متأخرة: ', 'Overdue: ') + overdue.length + (overdue.length ? '\n' + overdue.slice(0, 10).map((x) => '• ' + x.title + ' — ' + x.due_date).join('\n') : '') },
          { heading: L('الأهداف', 'Goals'), text: goals.length ? goals.slice(0, 12).map((x) => '• ' + x.title + ' — ' + (x.progress || 0) + '%').join('\n') : L('لا توجد أهداف مسجلة.', 'No goals recorded.') },
        ];
        if (meta[0] === 'admin') {
          sections.push({ heading: L('ملاحظات إدارية', 'Management notes'), text: notes || L('لا ملاحظات مضافة.', 'No notes added.') });
          sections.push({ heading: L('الإجراءات المقترحة', 'Suggested actions'), text: overdue.length ? L('ابدأ بالمهام المتأخرة (', 'Start with overdue tasks (') + overdue.length + L(' مهمة)، وحدد تاريخ لكل مهمة مفتوحة بدون تاريخ.', ' tasks) and set a due date for every open task without one.') : L('مفيش تأخيرات حالياً. راجع الأهداف اللي تقدمها أقل من 50%.', 'No delays right now. Review goals below 50% progress.') });
        } else {
          sections.push({ heading: L('ملاحظات إضافية', 'Additional notes'), text: notes || '—' });
        }
      } else {
        const code = meta[3].split(':')[1];
        const fb = (a, b, c) => a || b || c;
        const input = { idea: fb(subject, title, 'مشروع'), audience: fb(notes, subject, 'جمهور عام'), market: (state.user && state.user.city) || '', client: fb(author, title, 'عميل'), need: fb(subject, title, 'الاحتياج'), scope: notes || '', timeline: period || '', cost: '' };
        const res = await api('/generate/tool/' + code, { body: { input, lang: state.lang === 'en' ? 'en' : 'ar' } });
        if (!res || !res.result) throw new Error((res && (res.error || res.detail)) || 'failed');
        engine = res.result.engine || 'local';
        sections = [{ heading: L('بيانات المستند', 'Document details'), text: L('العنوان: ', 'Title: ') + (title || res.result.title || '') + '\n' + L('الفترة: ', 'Period: ') + (period || '—') + '\n' + L('مُعد المستند: ', 'Prepared by: ') + (author || '—') }].concat((res.result.sections || []).map((s) => ({ heading: s.heading, text: s.text || (s.points || []).join('\n') || '' })));
      }
      S.doc = { sections, engine };
      S.docTitle = title || meta[1];
      await refreshUser();
      render();
    } catch (e) {
      if (msg) msg.innerHTML = `<p class="muted" style="color:var(--bad)">${esc(errText(e))}</p>`;
    }
    return false;
  }

  // ---------- shared document export ----------
  function docHTML(d) {
    return `<!doctype html><html lang="${state.lang === 'en' ? 'en' : 'ar'}" dir="${state.lang === 'en' ? 'ltr' : 'rtl'}"><head><meta charset="utf-8"><title>${esc(d.title)}</title>
    <style>body{font-family:-apple-system,Segoe UI,Tahoma,Arial,sans-serif;color:#12203c;max-width:820px;margin:32px auto;padding:0 18px;line-height:1.8}
    h1{font-size:1.5rem;border-bottom:3px solid #c9a227;padding-bottom:10px}h2{font-size:1.05rem;margin-top:22px}
    .brand{color:#c9a227;font-weight:700;letter-spacing:1px;font-size:.8rem}pre{white-space:pre-wrap;font-family:inherit;margin:0}
    footer{margin-top:34px;font-size:.75rem;color:#6b7280;border-top:1px solid #e5e7eb;padding-top:10px}</style></head><body>
    <div class="brand">EDARA | إدارة</div><h1>${esc(d.title)}</h1>
    ${d.sections.map((s) => `<h2>${esc(s.heading)}</h2><pre>${esc(s.text)}</pre>`).join('')}
    <footer>${esc(L('أُنشئ داخل منصة إدارة. الأرقام والتقديرات استرشادية وليست ضمانًا.', 'Created inside EDARA. Figures and estimates are indicative, not a guarantee.'))} — ${esc(new Date().toISOString().slice(0, 10))}</footer></body></html>`;
  }
  function doExport(d) {
    const blob = new Blob([docHTML(d)], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (d.title || 'edara-document').replace(/[^\w\u0600-\u06FF -]/g, '').slice(0, 60) + '.html';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function doWord(d) {
    const html = docHTML(d)
      .replace('<html ', '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" ')
      .replace('<head>', '<head><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]-->');
    const blob = new Blob([html], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (d.title || 'edara-document').replace(/[^\w\u0600-\u06FF -]/g, '').slice(0, 60) + '.doc';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function doPrint(d) {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(docHTML(d)); w.document.close();
    setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 400);
  }

  window.MKT = {
    build,
    edit: (i, v) => { if (S.studio && S.studio.sections[i]) S.studio.sections[i].text = v; },
    save: async () => {
      const msg = document.getElementById('mkt-msg');
      try {
        const res = await api('/saved-tools', { body: { tool_code: 'marketing-studio', title: (S.studio && S.studio.title) || 'marketing', input: {}, output: studioDoc() } });
        if (msg) msg.innerHTML = res && res.ok ? `<p class="muted" style="color:var(--ok)">${esc(L('تم الحفظ في المحفوظات.', 'Saved to your archive.'))}</p>` : `<p class="muted" style="color:var(--bad)">${esc(errText(res))}</p>`;
      } catch (e) { if (msg) msg.innerHTML = `<p class="muted" style="color:var(--bad)">${esc(errText(e))}</p>`; }
    },
    exportDoc: () => doExport(studioDoc()),
    exportWord: () => doWord(studioDoc()),
    printDoc: () => doPrint(studioDoc()),
  };
  window.DOC = {
    build: docBuild,
    edit: (i, v) => { if (S.doc && S.doc.sections[i]) S.doc.sections[i].text = v; },
    exportDoc: () => doExport({ title: S.docTitle || 'EDARA', sections: (S.doc && S.doc.sections) || [] }),
    exportWord: () => doWord({ title: S.docTitle || 'EDARA', sections: (S.doc && S.doc.sections) || [] }),
    printDoc: () => doPrint({ title: S.docTitle || 'EDARA', sections: (S.doc && S.doc.sections) || [] }),
  };

  if (typeof routes === 'object' && routes) {
    routes['studio'] = () => pageStudio();
    routes['docgen'] = () => pageDocGen();
    const _ai = routes['ai'];
    if (typeof _ai === 'function') {
      routes['ai'] = async () => {
        const h = await _ai();
        return h + `<h2 class="section-title">${esc(L('استوديو التسويق والمستندات', 'Marketing studio and documents'))}</h2>
        <div class="grid cols3">
          <div class="card"><h3>📣 ${esc(L('استوديو التسويق', 'Marketing Studio'))}</h3><p>${esc(L('خطة حملة كاملة وأدوات إعلانات ومحتوى وتقويم نشر.', 'A full campaign plan plus ads, content and calendar tools.'))}</p><a class="btn ghost sm" href="#/studio">${esc(L('افتح', 'Open'))}</a></div>
          <div class="card"><h3>📄 ${esc(L('مولّد المستندات', 'Document Generator'))}</h3><p>${esc(L('تقارير أداء وإدارية من بياناتك، وخطط ودراسات وعروض بالذكاء الاصطناعي.', 'Performance and management reports from your data, plus AI plans, studies and proposals.'))}</p><a class="btn ghost sm" href="#/docgen">${esc(L('افتح', 'Open'))}</a></div>
        </div>`;
      };
    }
    const _dash = routes['dash'];
    if (typeof _dash === 'function') {
      routes['dash'] = async () => {
        const h = await _dash();
        return h + `<h2 class="section-title">${esc(L('تسويق ومستندات', 'Marketing and documents'))}</h2>
        <div class="grid cols3">
          <div class="card"><h3>📣 ${esc(L('استوديو التسويق', 'Marketing Studio'))}</h3><a class="btn ghost sm" href="#/studio">${esc(L('افتح', 'Open'))}</a></div>
          <div class="card"><h3>📄 ${esc(L('مولّد المستندات', 'Document Generator'))}</h3><a class="btn ghost sm" href="#/docgen">${esc(L('افتح', 'Open'))}</a></div>
        </div>`;
      };
    }
  }
})();
