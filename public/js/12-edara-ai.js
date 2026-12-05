// EDARA AI center (Phase 2): hub, Business Builder, Management Assistant, Financial forecast
// Loads after app.js + views.js; extends the router without touching existing pages.
(function () {
  const L = (ar, en) => (state.lang === 'en' ? en : ar);
  const money = (n) => (typeof fmtMoney === 'function' ? fmtMoney(Number(n) || 0, (state.user && state.user.currency) || 'EGP') : (Number(n) || 0).toFixed(0));
  const num = (v) => { const n = Number(String(v).replace(/,/g, '')); return Number.isFinite(n) ? n : 0; };
  const credits = () => (state.user && state.user.credits != null ? state.user.credits : 0);
  const B = { result: null, edits: {}, title: '', input: null, kind: '' };

  function note(txt) { return `<p class="muted" style="font-size:.8rem;margin-top:10px">${esc(txt)}</p>`; }
  function card(icon, title, body, href, btn) {
    return `<div class="card"><h3>${icon} ${esc(title)}</h3><p>${esc(body)}</p><a class="btn ghost sm" href="${href}">${esc(btn)}</a></div>`;
  }

  // ---------- EDARA AI hub ----------
  function pageAIHub() {
    const u = state.user || {};
    return `
    <div class="toolbar"><h2>EDARA AI</h2><span class="badge gold">${esc(L('الكريدت', 'Credits'))}: ${esc(String(u.credits != null ? u.credits : 0))}</span></div>
    <p class="muted">${esc(L('مركز الذكاء الاصطناعي داخل إدارة: أربعة مساعدين يعملون على بياناتك الحقيقية داخل المنصة. كل تحليل يستهلك كريدت واحد، وكل النتائج تقديرات تساعدك على القرار وليست ضمانات.', 'The AI center inside EDARA: four assistants working on your real in-platform data. Each analysis costs one credit, and every result is an estimate to support your decision, not a guarantee.'))}</p>
    <div class="grid cols3" style="margin-top:16px">
      ${card('🧠', L('مستشار الأعمال', 'Business Consultant'), L('تحليل فكرة، نموذج عمل، SWOT، استراتيجية نمو، وحل مشكلة إدارية — محادثة مع سياق مشاريعك ومهامك.', 'Analyse an idea, business model, SWOT, growth strategy, or a management problem — with your projects and tasks as context.'), '#/advisor', L('افتح المستشار', 'Open consultant'))}
      ${card('🏗️', L('باني الأعمال', 'Business Builder'), L('من فكرة إلى حزمة مشروع: وصف، جدوى بافتراضات معلنة، نموذج عمل، سوق ومنافسون، خطة تشغيل وتسويق وتوقعات مالية وجدول زمني — قابلة للتعديل والحفظ والتصدير.', 'From an idea to a full project pack: description, feasibility with stated assumptions, business model, market and competitors, operations, marketing, financials and timeline — editable, savable, exportable.'), '#/builder', L('ابدأ البناء', 'Start building'))}
      ${card('🗂️', L('المساعد الإداري', 'Management Assistant'), L('يرتب مهامك وأولوياتك، يقرأ أهدافك ومشاريعك، يكتشف التأخير ويقترح حلولًا عملية. لا ينفذ أي مهمة خارج المنصة.', 'Organises tasks and priorities, reads your goals and projects, spots delays and suggests practical fixes. It does not execute anything outside the platform.'), '#/assistant', L('افتح المساعد', 'Open assistant'))}
      ${card('📊', L('المساعد المالي', 'Financial Assistant'), L('إيرادات ومصروفات، صافي الربح، هامش الربح، نقطة التعادل، تحليل التكاليف، تسعير المنتجات، وتوقع التدفق النقدي.', 'Revenue and expenses, net profit, margin, break-even, cost analysis, product pricing and cash-flow projection.'), '#/finance', L('المركز المالي', 'Finance center'))}
      ${card('📈', L('توقع التدفق النقدي', 'Cash-flow forecast'), L('توقع 6 أو 12 شهرًا مبني على أرقامك وافتراضاتك، مع توضيح أن التوقع تقدير وليس ضمانًا.', 'A 6 or 12 month projection built on your own numbers and assumptions, clearly marked as an estimate, not a guarantee.'), '#/forecast', L('افتح التوقع', 'Open forecast'))}
      ${card('🏛️', L('مجلس الإدارة', 'Board of Agents'), L('تحليل متعدد الزوايا (CEO/CFO/CMO/COO) لمشكلة واحدة مع توصيات.', 'A multi-angle analysis (CEO/CFO/CMO/COO) of one challenge with recommendations.'), '#/board', L('افتح المجلس', 'Open board'))}
    </div>
    ${note(L('المساعدون يعملون فقط على بياناتك داخل إدارة. لا نرسل بريدًا أو رسائل نيابة عنك، ولا ننفذ أي إجراء خارج المنصة.', 'The assistants work only on your data inside EDARA. They never send email or messages for you, and never act outside the platform.'))}`;
  }

  // ---------- Business Builder ----------
  function pageBuilder() {
    const r = B.result;
    let out = '';
    if (r) {
      out = `<div class="card" style="margin-top:16px"><div class="toolbar"><h3 style="margin:0">${esc(B.title || '')}</h3>
        <span class="badge">${r.engine === 'ai' ? L('ذكاء اصطناعي', 'AI') : L('محرك محلي', 'Local engine')}</span></div>
        <p class="muted" style="font-size:.8rem">${esc(L('عدّل أي قسم قبل الحفظ. التعديلات تُحفظ كما هي.', 'Edit any section before saving. Your edits are saved as written.'))}</p>
        ${r.sections.map((s, i) => `<label style="margin-top:12px">${esc(s.heading)}</label>
          <textarea id="sec-${i}" rows="4" oninput="EAI.edit(${i}, this.value)">${esc(B.edits[i] != null ? B.edits[i] : (s.text || (s.points || []).join('\n') || ''))}</textarea>`).join('')}
        <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn" onclick="EAI.save()">${esc(L('حفظ في مشاريعي', 'Save to my projects'))}</button>
          <button class="btn ghost" onclick="EAI.saveArchive()">${esc(L('حفظ في المحفوظات', 'Save to archive'))}</button>
          <button class="btn ghost" onclick="EAI.exportDoc()">${esc(L('تصدير ملف', 'Export file'))}</button>
          <button class="btn ghost" onclick="EAI.printDoc()">${esc(L('طباعة / PDF', 'Print / PDF'))}</button>
          <button class="btn ghost" onclick="EAI.exportWord()">${esc(L('تصدير Word', 'Word export'))}</button>
        </div>
        <div id="build-msg" style="margin-top:10px"></div>
      </div>
      ${note(L('التوقعات المالية في هذه الحزمة تقديرات مبنية على مدخلاتك وافتراضات معلنة، وليست وعدًا بأرباح.', 'Financial figures in this pack are estimates built on your inputs and stated assumptions. They are not a promise of profit.'))}`;
    }
    return `
    <div class="toolbar"><h2>${esc(L('باني الأعمال', 'Business Builder'))}</h2><a class="btn ghost sm" href="#/ai">← EDARA AI</a></div>
    <p class="muted">${esc(L('اكتب فكرتك، والنظام يبني حزمة مشروع كاملة. كل بناء يستهلك كريدت واحد.', 'Write your idea and the system builds a full project pack. Each build costs one credit.'))}</p>
    <form class="card" id="builder-form" onsubmit="return EAI.build(event)">
      <label>${esc(L('فكرة المشروع', 'Business idea'))} *</label>
      <textarea name="idea" rows="3" required></textarea>
      <label>${esc(L('الجمهور المستهدف', 'Target audience'))}</label>
      <input name="audience">
      <label>${esc(L('السوق / البلد', 'Market / country'))}</label>
      <input name="market" value="${esc((state.user && state.user.country) || '')}">
      <label>${esc(L('رأس المال المتاح', 'Available capital'))}</label>
      <input name="budget" type="number" min="0" step="any">
      <label>${esc(L('القناة الرئيسية', 'Main channel'))}</label>
      <input name="channel">
      <label>${esc(L('نوع البناء', 'Build type'))}</label>
      <select name="kind">
        <option value="launch">${esc(L('بناء منظم (محرك محلي + إثراء ذكاء اصطناعي)', 'Structured build (local engine + AI enrichment)'))}</option>
        <option value="ai">${esc(L('تقرير ذكاء اصطناعي موسّع', 'Extended AI report'))}</option>
      </select>
      <div id="build-msg2"></div>
      <button class="btn" type="submit" style="margin-top:14px">${esc(L('ابنِ المشروع', 'Build the project'))}</button>
    </form>
    ${out}
    ${note(L('الحزمة تُبنى من مدخلاتك. الافتراضات المعلنة جزء من النتيجة ويمكنك تعديلها قبل الحفظ.', 'The pack is built from your inputs. Stated assumptions are part of the result and you can edit them before saving.'))}`;
  }

  async function build(ev) {
    ev.preventDefault();
    const f = ev.target;
    const input = {
      idea: f.idea.value.trim(),
      audience: f.audience.value.trim(),
      market: f.market.value.trim(),
      budget: f.budget.value.trim(),
      channel: f.channel.value.trim(),
      currency: (state.user && state.user.currency) || 'EGP',
    };
    if (!input.idea) return false;
    const kind = f.kind.value;
    const msg = document.getElementById('build-msg2');
    if (msg) msg.innerHTML = `<p class="muted">${esc(L('جارٍ البناء... قد يستغرق بعض الوقت.', 'Building... this can take a moment.'))}</p>`;
    try {
      let result;
      if (kind === 'ai') {
        const prompt = L(
          'ابنِ حزمة مشروع كاملة لهذه الفكرة: ' + input.idea + ' | الجمهور: ' + (input.audience || 'غير محدد') + ' | السوق: ' + (input.market || 'غير محدد') + ' | رأس المال: ' + (input.budget || 'غير محدد') + ' ' + input.currency + ' | القناة: ' + (input.channel || 'غير محدد') + '.\n' +
          'اكتب الأقسام التالية كل قسم بترويسة تبدأ بـ "### " ولا تكتب أي مقدمة:\n' +
          '### وصف المشروع\n### دراسة جدوى أولية (اذكر كل الافتراضات صراحة)\n### نموذج العمل التجاري\n### السوق والمنافسون\n### العملاء المستهدفون\n### خطة التشغيل\n### الخطة التسويقية\n### التوقعات المالية (تقديرات بافتراضات، بدون وعود أرباح)\n### خطة تنفيذ زمنية\n' +
          'كن عمليًا ومحددًا، واستخدم الجنيه المصري في الأرقام.',
          'Build a complete project pack for this idea: ' + input.idea + ' | Audience: ' + (input.audience || 'unspecified') + ' | Market: ' + (input.market || 'unspecified') + ' | Capital: ' + (input.budget || 'unspecified') + ' ' + input.currency + ' | Channel: ' + (input.channel || 'unspecified') + '.\n' +
          'Write these sections, each with a heading line starting "### ", no preamble:\n' +
          '### Project description\n### Preliminary feasibility (state every assumption explicitly)\n### Business model canvas\n### Market and competitors\n### Target customers\n### Operations plan\n### Marketing plan\n### Financial projections (estimates with assumptions, no profit promises)\n### Implementation timeline\n' +
          'Be practical and specific, and use EGP for money figures.');
        const res = await api('/advisor/message', { body: { message: prompt, lang: state.lang === 'en' ? 'en' : 'ar' } });
        if (!res || !res.reply) throw new Error('empty');
        result = { title: L('حزمة مشروع: ', 'Project pack: ') + input.idea.slice(0, 70), engine: 'ai', sections: splitSections(res.reply) };
      } else {
        const res = await api('/generate/mode/launch', { body: { input, lang: state.lang === 'en' ? 'en' : 'ar' } });
        if (!res || !res.result) throw new Error((res && res.error) || 'failed');
        result = res.result;
      }
      B.result = result; B.edits = {}; B.title = result.title; B.input = input; B.kind = kind;
      if (result.sections) result.sections.forEach((s, i) => { B.edits[i] = s.text || (s.points || []).join('\n') || (s.table ? s.table.rows.map((r) => r.join(' | ')).join('\n') : ''); });
      await refreshUser();
      render();
    } catch (e) {
      const m = document.getElementById('build-msg2');
      if (m) m.innerHTML = `<p class="muted" style="color:var(--bad)">${esc(errText(e))}</p>`;
    }
    return false;
  }

  function splitSections(text) {
    const parts = String(text || '').split(/\n?\s*###\s+/).map((s) => s.trim()).filter(Boolean);
    if (parts.length < 2) return [{ heading: L('نتيجة التحليل', 'Analysis'), text: String(text || '') }];
    return parts.map((p) => {
      const nl = p.indexOf('\n');
      const heading = nl === -1 ? p : p.slice(0, nl).trim();
      const body = nl === -1 ? '' : p.slice(nl + 1).trim();
      return { heading, text: body };
    });
  }

  function errText(e) {
    const d = (e && (e.detail || e.error)) || (e && e.message) || '';
    if (String(d).indexOf('no_credits') !== -1) return L('لا يوجد كريدت كافٍ. الكريدت يتجدد مع خطتك.', 'Not enough credits. Credits renew with your plan.');
    if (String(d).indexOf('advisor_setup_required') !== -1) return L('محرك الذكاء الاصطناعي غير مهيأ حاليًا على السيرفر.', 'The AI engine is not configured on the server right now.');
    if (String(d).indexOf('limit_reached') !== -1) return L('وصلت لحد الاستخدام اليومي في خطتك.', 'You reached your plan daily limit.');
    return L('تعذر إتمام الطلب: ', 'Request failed: ') + String(d).slice(0, 120);
  }

  async function refreshUser() { try { const u = await api('/auth/me'); if (u && u.id) state.user = u; } catch (e) {} }

  function currentDoc() {
    const secs = (B.result && B.result.sections) || [];
    return {
      title: B.title || L('حزمة مشروع', 'Project pack'),
      sections: secs.map((s, i) => ({ heading: s.heading, text: B.edits[i] != null ? B.edits[i] : '' })),
    };
  }

  async function save() {
    const d = currentDoc();
    const msg = document.getElementById('build-msg');
    try {
      const res = await api('/projects', { body: { title: d.title.slice(0, 190), idea: (B.input && B.input.idea) || '', mode: 'builder', currency: (state.user && state.user.currency) || 'EGP', content: { sections: d.sections, engine: B.result && B.result.engine } } });
      if (res && res.ok) { if (msg) msg.innerHTML = `<p class="muted" style="color:var(--ok)">${esc(L('تم الحفظ في مشاريعي.', 'Saved to your projects.'))}</p>`; }
      else if (msg) msg.innerHTML = `<p class="muted" style="color:var(--bad)">${esc(errText(res))}</p>`;
    } catch (e) { if (msg) msg.innerHTML = `<p class="muted" style="color:var(--bad)">${esc(errText(e))}</p>`; }
  }

  async function saveArchive() {
    const d = currentDoc();
    const msg = document.getElementById('build-msg');
    try {
      const res = await api('/saved-tools', { body: { tool_code: 'builder', title: d.title, input: B.input || {}, output: { sections: d.sections, engine: B.result && B.result.engine } } });
      if (msg) msg.innerHTML = res && res.ok ? `<p class="muted" style="color:var(--ok)">${esc(L('تم الحفظ في المحفوظات.', 'Saved to your archive.'))}</p>` : `<p class="muted" style="color:var(--bad)">${esc(errText(res))}</p>`;
    } catch (e) { if (msg) msg.innerHTML = `<p class="muted" style="color:var(--bad)">${esc(errText(e))}</p>`; }
  }

  function docHTML() {
    const d = currentDoc();
    return `<!doctype html><html lang="${state.lang === 'en' ? 'en' : 'ar'}" dir="${state.lang === 'en' ? 'ltr' : 'rtl'}"><head><meta charset="utf-8"><title>${esc(d.title)}</title>
    <style>body{font-family:-apple-system,Segoe UI,Tahoma,Arial,sans-serif;color:#12203c;max-width:820px;margin:32px auto;padding:0 18px;line-height:1.7}
    h1{font-size:1.5rem;color:#12203c;border-bottom:3px solid #c9a227;padding-bottom:10px}h2{font-size:1.05rem;color:#12203c;margin-top:22px}
    .brand{color:#c9a227;font-weight:700;letter-spacing:1px;font-size:.8rem}footer{margin-top:34px;font-size:.75rem;color:#6b7280;border-top:1px solid #e5e7eb;padding-top:10px}
    pre{white-space:pre-wrap;font-family:inherit;margin:0}</style></head><body>
    <div class="brand">EDARA | إدارة</div><h1>${esc(d.title)}</h1>
    ${d.sections.map((s) => `<h2>${esc(s.heading)}</h2><pre>${esc(s.text)}</pre>`).join('')}
    <footer>${esc(L('أُنشئ داخل منصة إدارة. الأرقام والتوقعات تقديرات مبنية على مدخلات وافتراضات معلنة وليست ضمانًا.', 'Created inside EDARA. Figures and projections are estimates based on stated inputs and assumptions, not a guarantee.'))} — ${esc(new Date().toISOString().slice(0, 10))}</footer></body></html>`;
  }

  function exportDoc() {
    const html = docHTML();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (B.title || 'edara-project').replace(/[^\w\u0600-\u06FF -]/g, '').slice(0, 60) + '.html';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function exportWord() {
    const d = currentDoc();
    const html = docHTML()
      .replace('<html ', '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" ')
      .replace('<head>', '<head><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]-->');
    const blob = new Blob([html], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (d.title || 'edara-document').replace(/[^\w\u0600-\u06FF -]/g, '').slice(0, 60) + '.doc';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function printDoc() {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(docHTML());
    w.document.close();
    setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 400);
  }

  // ---------- Management Assistant ----------
  let asst = { data: null, reply: '' };

  async function pageAssistant() {
    const [t, g, p, fin] = await Promise.all([
      api('/tasks').catch(() => ({ tasks: [] })),
      api('/goals').catch(() => ({ goals: [] })),
      api('/projects').catch(() => ({ projects: [] })),
      api('/finance').catch(() => ({ totals: { revenue: 0, expenses: 0, net: 0 } })),
    ]);
    asst.data = { tasks: t.tasks || [], goals: g.goals || [], projects: p.projects || [], totals: fin.totals || {} };
    const d = asst.data;
    const today = new Date().toISOString().slice(0, 10);
    const in7 = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    const open = d.tasks.filter((x) => !x.done);
    const overdue = open.filter((x) => x.due_date && x.due_date < today);
    const soon = open.filter((x) => x.due_date && x.due_date >= today && x.due_date <= in7);
    const noDate = open.filter((x) => !x.due_date);
    const goalsOpen = d.goals.filter((x) => Number(x.progress) < 100);
    const avg = goalsOpen.length ? Math.round(goalsOpen.reduce((s, x) => s + Number(x.progress || 0), 0) / goalsOpen.length) : 0;

    return `
    <div class="toolbar"><h2>${esc(L('المساعد الإداري', 'Management Assistant'))}</h2><a class="btn ghost sm" href="#/ai">← EDARA AI</a></div>
    <div class="grid cols3">
      <div class="card dash-stat"><div class="num" style="color:var(--bad)">${overdue.length}</div><div class="muted">${esc(L('مهام متأخرة', 'Overdue tasks'))}</div></div>
      <div class="card dash-stat"><div class="num">${soon.length}</div><div class="muted">${esc(L('تستحق في 7 أيام', 'Due in 7 days'))}</div></div>
      <div class="card dash-stat"><div class="num">${avg}%</div><div class="muted">${esc(L('متوسط تقدم الأهداف', 'Average goal progress'))}</div></div>
    </div>
    <h2 class="section-title">${esc(L('ما يحتاج انتباهك الآن', 'What needs attention now'))}</h2>
    <div class="card">
      ${overdue.length ? `<h4>${esc(L('متأخرة', 'Overdue'))}</h4><ul>${overdue.slice(0, 8).map((x) => `<li>${esc(x.title)} — ${esc(x.due_date)}</li>`).join('')}</ul>` : `<p class="muted">${esc(L('لا مهام متأخرة.', 'No overdue tasks.'))}</p>`}
      ${soon.length ? `<h4>${esc(L('قريبة', 'Due soon'))}</h4><ul>${soon.slice(0, 8).map((x) => `<li>${esc(x.title)} — ${esc(x.due_date)}</li>`).join('')}</ul>` : ''}
      ${noDate.length ? `<h4>${esc(L('بدون تاريخ', 'No due date'))}</h4><ul>${noDate.slice(0, 8).map((x) => `<li>${esc(x.title)}</li>`).join('')}</ul>` : ''}
      ${goalsOpen.length ? `<h4>${esc(L('أهداف تحتاج دفعة', 'Goals that need a push'))}</h4><ul>${goalsOpen.slice(0, 6).map((x) => `<li>${esc(x.title)} — ${esc(String(x.progress || 0))}%</li>`).join('')}</ul>` : ''}
    </div>
    <h2 class="section-title">${esc(L('تحليل وتوصيات', 'Analysis and recommendations'))}</h2>
    <div class="card">
      <button class="btn" onclick="EAI.analyze()">${esc(L('حلّل بالذكاء الاصطناعي (1 كريدت)', 'Analyse with AI (1 credit)'))}</button>
      <div id="asst-out" style="margin-top:12px">${asst.reply ? `<pre style="white-space:pre-wrap;font-family:inherit;margin:0">${esc(asst.reply)}</pre>` : ''}</div>
    </div>
    <h2 class="section-title">${esc(L('إضافة سريعة', 'Quick add'))}</h2>
    <div class="grid cols3">
      <form class="card" onsubmit="return EAI.addTask(event)"><h4>${esc(L('مهمة جديدة', 'New task'))}</h4>
        <label>${esc(L('العنوان', 'Title'))}</label><input name="title" required>
        <label>${esc(L('تاريخ الاستحقاق', 'Due date'))}</label><input name="due_date" type="date">
        <button class="btn sm" type="submit" style="margin-top:10px">${esc(L('أضف', 'Add'))}</button></form>
      <form class="card" onsubmit="return EAI.addGoal(event)"><h4>${esc(L('هدف جديد', 'New goal'))}</h4>
        <label>${esc(L('العنوان', 'Title'))}</label><input name="title" required>
        <label>${esc(L('تاريخ الاستحقاق', 'Due date'))}</label><input name="due_date" type="date">
        <button class="btn sm" type="submit" style="margin-top:10px">${esc(L('أضف', 'Add'))}</button></form>
      <div class="card"><h4>${esc(L('الصورة المالية', 'Money snapshot'))}</h4>
        <p class="muted">${esc(L('إيرادات', 'Revenue'))}: ${esc(money(d.totals.revenue || 0))}<br>${esc(L('مصروفات', 'Expenses'))}: ${esc(money(d.totals.expenses || 0))}<br>${esc(L('صافي', 'Net'))}: ${esc(money(d.totals.net || 0))}</p>
        <a class="btn ghost sm" href="#/finance">${esc(L('المركز المالي', 'Finance center'))}</a></div>
    </div>
    ${note(L('المساعد يقرأ مهامك وأهدافك ومشاريعك داخل إدارة ويقترح خطوات. لا ينفذ أي مهمة خارج المنصة ولا يرسل رسائل نيابة عنك.', 'The assistant reads your tasks, goals and projects inside EDARA and suggests steps. It does not execute anything outside the platform or send messages on your behalf.'))}`;
  }

  async function analyze() {
    const d = asst.data || { tasks: [], goals: [], projects: [], totals: {} };
    const out = document.getElementById('asst-out');
    if (out) out.innerHTML = `<p class="muted">${esc(L('جارٍ التحليل...', 'Analysing...'))}</p>`;
    const today = new Date().toISOString().slice(0, 10);
    const payload = {
      tasks: d.tasks.filter((x) => !x.done).slice(0, 25).map((x) => ({ t: x.title, due: x.due_date || null })),
      goals: d.goals.slice(0, 15).map((x) => ({ t: x.title, p: x.progress, due: x.due_date || null })),
      projects: d.projects.slice(0, 10).map((x) => ({ t: x.title, s: x.status })),
      money: { revenue: d.totals.revenue || 0, expenses: d.totals.expenses || 0, net: d.totals.net || 0, currency: (state.user && state.user.currency) || 'EGP' },
      today,
    };
    const msg = L(
      'هذه بياناتي الفعلية داخل إدارة (JSON). حلّلها وأعطني: 1) أهم 3 أولويات الآن ولماذا، 2) التأخير أو المخاطر التي تراها، 3) خطة عملية لسبعة أيام، 4) ملاحظة واحدة على الأرقام المالية إن وجدت. كن محددًا ومختصرًا ولا تخترع أرقامًا غير موجودة.\n' + JSON.stringify(payload),
      'This is my real data inside EDARA (JSON). Analyse it and give me: 1) the top 3 priorities now and why, 2) delays or risks you see, 3) a practical seven-day plan, 4) one observation on the financial figures if any. Be specific and short, never invent numbers that are not there.\n' + JSON.stringify(payload));
    try {
      const res = await api('/advisor/message', { body: { message: msg, lang: state.lang === 'en' ? 'en' : 'ar' } });
      asst.reply = (res && res.reply) || '';
      await refreshUser();
      if (out) out.innerHTML = asst.reply ? `<pre style="white-space:pre-wrap;font-family:inherit;margin:0">${esc(asst.reply)}</pre>` : `<p class="muted" style="color:var(--bad)">${esc(errText(res))}</p>`;
    } catch (e) {
      if (out) out.innerHTML = `<p class="muted" style="color:var(--bad)">${esc(errText(e))}</p>`;
    }
  }

  async function addTask(ev) {
    ev.preventDefault();
    const f = ev.target;
    try { await api('/tasks', { body: { title: f.title.value.trim(), due_date: f.due_date.value || null } }); asst.data = null; render(); } catch (e) {}
    return false;
  }
  async function addGoal(ev) {
    ev.preventDefault();
    const f = ev.target;
    try { await api('/goals', { body: { title: f.title.value.trim(), due_date: f.due_date.value || null } }); asst.data = null; render(); } catch (e) {}
    return false;
  }

  // ---------- Financial forecast + pricing ----------
  function pageForecast() {
    return `
    <div class="toolbar"><h2>${esc(L('توقع التدفق النقدي', 'Cash-flow forecast'))}</h2><a class="btn ghost sm" href="#/finance">← ${esc(L('المركز المالي', 'Finance'))}</a></div>
    <p class="muted">${esc(L('توقع مبني على أرقامك وافتراضاتك. كل النتائج تقديرات وليست ضمانًا.', 'A projection built on your numbers and assumptions. All results are estimates, not a guarantee.'))}</p>
    <form class="card" onsubmit="return EAI.forecast(event)">
      <label>${esc(L('متوسط الإيراد الشهري', 'Average monthly revenue'))}</label><input name="rev" type="number" min="0" step="any" value="0">
      <label>${esc(L('متوسط المصروف الشهري', 'Average monthly expenses'))}</label><input name="exp" type="number" min="0" step="any" value="0">
      <label>${esc(L('نمو الإيراد الشهري %', 'Monthly revenue growth %'))}</label><input name="rg" type="number" step="any" value="5">
      <label>${esc(L('نمو المصروف الشهري %', 'Monthly expense growth %'))}</label><input name="eg" type="number" step="any" value="2">
      <label>${esc(L('عدد الأشهر', 'Months'))}</label><select name="n"><option value="6">6</option><option value="12">12</option></select>
      <button class="btn" type="submit" style="margin-top:14px">${esc(L('احسب التوقع', 'Run forecast'))}</button>
    </form>
    <div id="fc-out"></div>
    <h2 class="section-title">${esc(L('تسعير منتج أو خدمة', 'Product or service pricing'))}</h2>
    <form class="card" onsubmit="return EAI.price(event)">
      <label>${esc(L('التكلفة المباشرة للوحدة', 'Direct cost per unit'))}</label><input name="cost" type="number" min="0" step="any" value="0">
      <label>${esc(L('هامش الربح المستهدف %', 'Target profit margin %'))}</label><input name="margin" type="number" min="0" max="95" step="any" value="30">
      <button class="btn" type="submit" style="margin-top:14px">${esc(L('احسب السعر', 'Calculate price'))}</button>
    </form>
    <div id="pr-out"></div>`;
  }

  function forecast(ev) {
    ev.preventDefault();
    const f = ev.target;
    const rev0 = num(f.rev.value), exp0 = num(f.exp.value), rg = num(f.rg.value) / 100, eg = num(f.eg.value) / 100, n = Number(f.n.value) || 6;
    let cum = 0, rows = '';
    const fmt = (x) => money(x);
    for (let i = 1; i <= n; i++) {
      const r = rev0 * Math.pow(1 + rg, i);
      const e = exp0 * Math.pow(1 + eg, i);
      const net = r - e;
      cum += net;
      rows += `<tr><td>${i}</td><td>${esc(fmt(r))}</td><td>${esc(fmt(e))}</td><td>${esc(fmt(net))}</td><td>${esc(fmt(cum))}</td></tr>`;
    }
    const out = document.getElementById('fc-out');
    out.innerHTML = `<div class="card" style="margin-top:16px"><table><thead><tr>
      <th>${esc(L('شهر', 'Month'))}</th><th>${esc(L('إيراد تقديري', 'Est. revenue'))}</th><th>${esc(L('مصروف تقديري', 'Est. expenses'))}</th><th>${esc(L('صافي تقديري', 'Est. net'))}</th><th>${esc(L('تراكمي', 'Cumulative'))}</th>
      </tr></thead><tbody>${rows}</tbody></table>
      <p class="muted" style="margin-top:10px;font-size:.8rem">${esc(L('هذه تقديرات مبنية على نمو ثابت شهري تفترضه أنت، وليست ضمانًا. غيّر الافتراضات لترى أثرها.', 'These are estimates built on a constant monthly growth you assume, not a guarantee. Change the assumptions to see their effect.'))}</p></div>`;
    return false;
  }

  function price(ev) {
    ev.preventDefault();
    const f = ev.target;
    const cost = num(f.cost.value), m = Math.min(95, num(f.margin.value)) / 100;
    const p = m >= 0.95 ? cost : cost / (1 - m);
    const profit = p - cost;
    document.getElementById('pr-out').innerHTML = `<div class="card" style="margin-top:16px">
      <p><b>${esc(L('السعر المقترح للوحدة', 'Suggested unit price'))}:</b> ${esc(money(p))}</p>
      <p class="muted">${esc(L('ربح الوحدة', 'Profit per unit'))}: ${esc(money(profit))} · ${esc(L('الهامش', 'Margin'))}: ${esc(String(Math.round(m * 100)))}%</p>
      <p class="muted" style="font-size:.8rem">${esc(L('سعر حسابي مبني على تكلفتك وهامشك المستهدف. راجع السوق وسعر المنافسين قبل الاعتماد عليه.', 'A calculated price from your cost and target margin. Check the market and competitor prices before relying on it.'))}</p></div>`;
    return false;
  }

  window.EAI = { build, save, saveArchive, exportDoc, printDoc, exportWord, edit: (i, v) => { B.edits[i] = v; }, analyze, addTask, addGoal, forecast, price };

  function aiStrip() {
    return `<h2 class="section-title">EDARA AI</h2><div class="grid cols3">
      ${card('🧠', L('مستشار الأعمال', 'Business Consultant'), L('تحليل فكرة أو مشكلة إدارية بسياق مشاريعك.', 'Analyse an idea or a management problem with your projects as context.'), '#/advisor', L('افتح', 'Open'))}
      ${card('🏗️', L('باني الأعمال', 'Business Builder'), L('حزمة مشروع كاملة من فكرة واحدة، قابلة للتعديل والتصدير.', 'A full project pack from one idea, editable and exportable.'), '#/builder', L('ابدأ', 'Start'))}
      ${card('🗂️', L('المساعد الإداري', 'Management Assistant'), L('أولوياتك وتأخيراتك وخطة سبعة أيام.', 'Your priorities, delays and a seven-day plan.'), '#/assistant', L('افتح', 'Open'))}
    </div>`;
  }

  if (typeof routes === 'object' && routes) {
    routes['ai'] = () => pageAIHub();
    routes['builder'] = () => pageBuilder();
    routes['assistant'] = () => pageAssistant();
    routes['forecast'] = () => pageForecast();
    if (typeof routes['dash'] === 'function') {
      const _dash = routes['dash'];
      routes['dash'] = async () => { const h = await _dash(); return h + aiStrip(); };
    }
  }

  // add the EDARA AI entry to the main navigation without touching the existing nav code
  try {
    const _rn = window.renderNav;
    if (typeof _rn === 'function') {
      window.renderNav = function () {
        _rn.apply(this, arguments);
        try {
          const nav = document.getElementById('nav');
          if (nav && state.user && !nav.querySelector('a[data-r="ai"]')) {
            const a = document.createElement('a');
            a.href = '#/ai'; a.setAttribute('data-r', 'ai');
            a.innerHTML = '<i class="ni">✨</i><span>' + (state.lang === 'en' ? 'EDARA AI' : 'إدارة AI') + '</span>';
            nav.insertBefore(a, nav.firstChild);
            const r = (location.hash.replace('#/', '').split('/')[0]) || 'home';
            if (['ai', 'builder', 'assistant', 'forecast'].indexOf(r) !== -1) a.classList.add('active');
          }
        } catch (e) {}
      };
      try { window.renderNav(); } catch (e) {}
    }
  } catch (e) {}
})();
