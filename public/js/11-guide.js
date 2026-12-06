// EDARA | إدارة - site explainer video (landing, dashboard, #/guide)
(function () {
  const css = document.createElement('style');
  css.textContent = '.guide-card{margin:22px auto;max-width:880px;width:100%}.guide-card h3{margin:0 0 6px}.guide-card p{margin:0 0 10px}.guide-video{position:relative;width:100%;aspect-ratio:16/9;background:#0b1426;border:2px solid var(--gold,#d4af37);border-radius:12px;overflow:hidden}.guide-video video{position:absolute;inset:0;width:100%;height:100%;display:block}.guide-toc{margin-top:12px;font-size:.9rem;line-height:1.9}@media(max-width:760px){.guide-card{margin:14px auto}}';
  document.head.appendChild(css);
  const L = () => (typeof state !== 'undefined' && state.lang === 'en') ? 'en' : 'ar';
  const T = {
    ar: { t: 'شاهد شرح الموقع كامل', d: 'فيديو قصير يمشي معاك على كل الأقسام: الأدوات، الأوضاع، المستشار، المالية، العملاء، المستندات، المجلس، اقتصاد المهارات، المساحات والأسعار. التعليق بالعربي والترجمة بالإنجليزي.', nav: '🎬 الشرح', page: 'شرح الموقع', fallback: 'المتصفح لا يدعم تشغيل الفيديو.' },
    en: { t: 'Watch the full site walkthrough', d: 'A short video covering every section: tools, modes, advisor, finance, CRM, documents, board, skills economy, workspaces and pricing. Arabic narration with English subtitles.', nav: '🎬 Guide', page: 'Site walkthrough', fallback: 'Your browser cannot play this video.' }
  };
  function card(big) {
    const x = T[L()];
    return /* hidden until the EDARA video is recorded */ '' && '<section id="guide-video" class="card guide-card"><h3>' + x.t + '</h3><p class="muted">' + x.d + '</p><div class="guide-video"><video controls playsinline preload="metadata" poster="/media/5-guide-poster.jpg" src="/media/10-guide.webm">' + x.fallback + '</video></div></section>';
  }
  const H = {
    ar: {
      'القناة': 'ده المكان اللي هتوصل منه لعملائك وتبيع فيه، مش قناة يوتيوب. مثلًا: واتساب، فيسبوك، إنستغرام، تيك توك، محل أو معرض، أو موقع. اكتب قناة أو اتنين بس.',
      'رأس المال': 'المبلغ اللي تقدر تبدأ بيه فعلًا، رقم فقط. العملة تكتبها في الخانة اللي بعده.',
      'ميزانيتك': 'المبلغ اللي تقدر تصرفه على البداية، رقم فقط.',
      'العملة': 'اكتب رمز العملة، مثل EGP للجنيه المصري أو USD للدولار.',
      'الجمهور': 'مين العميل اللي هتخدمه؟ اكتب سنه أو شغله أو احتياجه. مثال: موظفين شغالين ومعندهمش وقت يطبخوا.',
      'السوق': 'المدينة أو المنطقة اللي هتبيع فيها. مثال: الزقازيق والشرقية.',
      'فكرة': 'اكتب مشروعك في جملة أو اتنين: بتقدم إيه ولمين. مثال: مطبخ منزلي يجهز وجبات غداء صحية للموظفين.',
      'المشروع': 'اكتب مشروعك في جملة أو اتنين: بتقدم إيه ولمين.',
      'المرحلة': 'إنت فين دلوقتي؟ مثال: لسه فكرة، بجرب، أو شغال وعايز أكبر.',
      'أكبر تحدٍ': 'أكبر حاجة مضايقاك دلوقتي. مثال: مفيش عملاء، أو مش عارف أسعّر.',
      'المنافسون': 'أسماء مشاريع بتقدم نفس خدمتك، مفصولة بفواصل.'
    },
    en: {
      'Channel': 'This is where you reach and sell to customers, not a YouTube channel. For example: WhatsApp, Facebook, Instagram, TikTok, a shop, or a website. Write one or two.',
      'Main channel': 'This is where you reach and sell to customers, not a YouTube channel. For example: WhatsApp, Facebook, Instagram, TikTok, a shop, or a website. Write one or two.',
      'Available capital': 'The amount you can really start with, a number only. Put the currency in the next field.',
      'Your budget': 'The amount you can spend to start, a number only.',
      'Currency': 'Write the currency code, like EGP for Egyptian pounds or USD for dollars.',
      'Target audience': 'Who is the customer? Write their age, job or need. Example: busy office workers with no time to cook.',
      'Audience': 'Who is the customer? Write their age, job or need.',
      'Target market': 'The city or area where you will sell. Example: Zagazig and Sharqia.',
      'Market': 'The city or area where you will sell. Example: Zagazig and Sharqia.',
      'Business idea': 'Describe your project in one or two sentences: what you offer and to whom.',
      'Stage': 'Where are you now? For example: just an idea, testing, or running and want to grow.',
      'Biggest challenge': 'The biggest problem right now. Example: no customers, or unsure how to price.',
      'Competitors': 'Names of businesses offering the same thing, separated by commas.'
    }
  };
  function hints() {
    const app = document.getElementById('app'); if (!app) return;
    const map = H[L()];
    app.querySelectorAll('form label').forEach(lb => {
      if (lb.dataset.hint) return;
      const txt = lb.textContent.replace('*', '').trim();
      const key = Object.keys(map).find(k => txt === k || (L() === 'ar' && txt.startsWith(k)));
      if (!key) return;
      lb.dataset.hint = '1';
      const ren = L() === 'ar' ? { 'القناة الرئيسية': 'هتبيع وتوصل لعملائك منين؟', 'القناة': 'هتبيع وتوصل لعملائك منين؟' } : { 'Main channel': 'Where will you sell and reach customers?', 'Channel': 'Where will you sell and reach customers?' };
      if (ren[txt]) { lb.textContent = ren[txt]; const c0 = lb.nextElementSibling; if (c0 && c0.tagName === 'INPUT' && !c0.placeholder) c0.placeholder = L() === 'ar' ? 'مثال: واتساب وفيسبوك' : 'e.g. WhatsApp and Facebook'; }
      const ctl = lb.nextElementSibling; if (!ctl) return;
      const h = document.createElement('div'); h.className = 'field-hint'; h.textContent = map[key];
      h.style.cssText = 'font-size:.78rem;line-height:1.6;color:var(--gold,#d4af37);opacity:.9;margin:4px 2px 0';
      ctl.insertAdjacentElement('afterend', h);
    });
  }

  // ---- Fixes: finance currency picker + clearer empty projects page ----
  const X = {
    ar: { cur: 'عملة حسابك:', curHint: 'اختار عملة بلدك عشان الأرقام تظهر بيها.', noProj: 'لسه مفيش مشاريع محفوظة هنا. نتايج التوليد بتتحفظ في حسابك، وتقدر تبدأ مشروع جديد من الزر فوق.' },
    en: { cur: 'Your currency:', curHint: 'Pick your country currency so amounts show in it.', noProj: 'No saved projects here yet. Generated results are saved to your account; start a new project with the button above.' }
  };
  function fixes() {
    const app = document.getElementById('app'); if (!app) return;
    const r = location.hash.replace('#/', '').split('/')[0];
    const x = X[L()];
    if (r === 'finance' && !app.querySelector('#cur-pick') && typeof state !== 'undefined' && state.user) {
      const tb = app.querySelector('h2'); if (!tb) return;
      const cur = state.user.currency || 'EGP';
      const list = ['EGP', 'SAR', 'AED', 'KWD', 'USD', 'EUR'];
      if (!list.includes(cur)) list.push(cur);
      const d = document.createElement('div'); d.id = 'cur-pick'; d.style.cssText = 'margin:8px 0 14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap';
      d.innerHTML = '<span class="muted">' + x.cur + '</span><select style="width:auto;min-width:110px">' + list.map(c => '<option' + (c === cur ? ' selected' : '') + '>' + c + '</option>').join('') + '</select><span class="muted" style="font-size:.8rem">' + x.curHint + '</span>';
      d.querySelector('select').onchange = async e => {
        try { await api('/auth/me', { method: 'PUT', body: { currency: e.target.value } }); if (typeof refreshMe === 'function') await refreshMe(); if (typeof render === 'function') render(); } catch (err) {}
      };
      tb.insertAdjacentElement('afterend', d);
    }
    if (r === 'projects') {
      const p = [...app.querySelectorAll('.card p.muted')].find(e => e.textContent.trim() === '—');
      if (p) p.textContent = x.noProj;
    }
  }
  function apply() {
    hints();
    fixes();
    const app = document.getElementById('app'); if (!app) return;
    const r = location.hash.replace('#/', '').split('/')[0];
    const nav = document.getElementById('nav');
    if (nav && !nav.querySelector('[data-guide]')) {
      const a = document.createElement('a'); a.href = '#/guide'; a.dataset.guide = '1'; a.dataset.r = 'guide'; a.textContent = T[L()].nav;
      nav.insertBefore(a, nav.firstChild);
    }
    if (nav) nav.querySelectorAll('a[data-guide]').forEach(a => a.classList.toggle('active', r === 'guide'));
    if (r === 'guide') {
      if (!app.querySelector('#guide-video')) app.innerHTML = '<div class="toolbar"><h2>' + T[L()].page + '</h2></div>' + card(true);
      return;
    }
    if (app.querySelector('#guide-video')) return;
    if (r === '' || r === 'home') {
      const hero = app.querySelector('.hero');
      if (hero) hero.insertAdjacentHTML('afterend', card(false));
    } else if (r === 'dash') {
      if (app.children.length) app.firstElementChild.insertAdjacentHTML('afterend', card(false));
    }
  }
  let busy = false;
  function run() { if (busy) return; busy = true; try { apply(); } finally { setTimeout(() => { busy = false; }, 0); } }
  new MutationObserver(run).observe(document.getElementById('app'), { childList: true });
  new MutationObserver(run).observe(document.getElementById('nav'), { childList: true });
  window.addEventListener('hashchange', () => setTimeout(run, 50));

  // ---- Floating project assistant chat (uses the existing advisor API) ----
  const C = {
    ar: { open: '💬 اسأل مساعد المشروع', title: 'مساعد المشروع', hello: 'أهلًا! اسألني عن أي حاجة تخص مشروعك: الفكرة، الأسعار، التسويق، العملاء، الخطة، أو إزاي تستخدم أي قسم في الموقع.', ph: 'اكتب سؤالك…', send: 'إرسال', login: 'سجّل الدخول الأول عشان تستخدم المساعد.', cost: 'كل رسالة بتخصم رصيد واحد من رصيدك.', err: 'حصلت مشكلة. جرّب تاني بعد شوية.', nocredit: 'رصيدك خلص. رقّي الباقة من صفحة الأسعار.', close: 'إغلاق' },
    en: { open: '💬 Ask the project assistant', title: 'Project assistant', hello: 'Hi! Ask me anything about your project: the idea, pricing, marketing, customers, the plan, or how to use any part of the site.', ph: 'Type your question…', send: 'Send', login: 'Please log in first to use the assistant.', cost: 'Each message uses 1 credit.', err: 'Something went wrong. Please try again shortly.', nocredit: 'You are out of credits. Upgrade from the Pricing page.', close: 'Close' }
  };
  const cs = document.createElement('style');
  cs.textContent = '#pa-btn{position:fixed;bottom:16px;inset-inline-start:16px;z-index:9998;background:var(--gold,#d4af37);color:#111;border:0;border-radius:999px;padding:12px 18px;font-weight:700;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.4)}#pa-panel{position:fixed;bottom:16px;inset-inline-start:16px;z-index:9999;width:360px;max-width:calc(100vw - 24px);height:480px;max-height:calc(100vh - 32px);display:none;flex-direction:column;background:#0f172a;border:1px solid var(--gold,#d4af37);border-radius:14px;overflow:hidden;box-shadow:0 8px 28px rgba(0,0,0,.5)}#pa-panel.open{display:flex}#pa-head{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#0b1426;color:var(--gold,#d4af37);font-weight:700}#pa-head button{background:none;border:0;color:#fff;font-size:1.1rem;cursor:pointer}#pa-log{flex:1;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:8px}.pa-m{padding:8px 12px;border-radius:12px;font-size:.9rem;line-height:1.7;white-space:pre-wrap;max-width:90%}.pa-u{align-self:flex-start;background:#1e293b;color:#fff}.pa-a{align-self:flex-end;background:#14213d;color:#e8e8e8;border:1px solid #2a3a5c}#pa-note{font-size:.72rem;color:#94a3b8;padding:0 12px 6px}#pa-form{display:flex;gap:6px;padding:8px;border-top:1px solid #22304f}#pa-form textarea{flex:1;resize:none;height:44px;border-radius:8px;border:1px solid #2a3a5c;background:#111c33;color:#fff;padding:8px;font:inherit}#pa-form button{background:var(--gold,#d4af37);border:0;border-radius:8px;padding:0 14px;font-weight:700;cursor:pointer}@media(max-width:760px){#pa-panel{inset-inline-start:8px;bottom:8px;width:calc(100vw - 16px);height:70vh}#pa-btn{bottom:76px;padding:0;width:50px;height:50px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.25rem}#pa-btn .pa-lbl{display:none}}.ws-sum{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 14px}.ws-sum-item{flex:1 1 150px;background:var(--panel2,#161b22);border:1px solid var(--border);border-radius:14px;padding:10px 12px;text-align:center}.ws-sum-num{font-weight:800;font-size:1.15rem;color:var(--gold,#d4af37);line-height:1.4}.ws-sum-lbl{font-size:.75rem;color:var(--muted);margin-top:2px}@media(max-width:420px){.ws-sum-item{flex:1 1 44%;padding:8px}.ws-sum-num{font-size:1rem}}.dash-stat .num{font-size:1.05rem;line-height:1.5}@media(max-width:420px){#topbar{padding:6px 8px;gap:6px}.top-actions{gap:4px}#topbar .btn{padding:6px 9px;font-size:.8rem}#topbar .brand{font-size:.95rem}}';
  document.head.appendChild(cs);
  const btn = document.createElement('button'); btn.id = 'pa-btn'; btn.type = 'button';
  const panel = document.createElement('div'); panel.id = 'pa-panel';
  document.body.appendChild(btn); document.body.appendChild(panel);
  let paBuilt = '';
  function paBuild() {
    const x = C[L()]; if (paBuilt === L()) return; paBuilt = L();
    btn.innerHTML = '<span class="pa-ico">💬</span><span class="pa-lbl">' + x.open.replace('💬 ', '') + '</span>';
    panel.innerHTML = '<div id="pa-head"><span>' + x.title + '</span><button type="button" id="pa-close" aria-label="' + x.close + '">✕</button></div><div id="pa-log"><div class="pa-m pa-a">' + x.hello + '</div></div><div id="pa-note">' + x.cost + '</div><form id="pa-form"><textarea required placeholder="' + x.ph + '"></textarea><button type="submit">' + x.send + '</button></form>';
    panel.querySelector('#pa-close').onclick = () => { panel.classList.remove('open'); btn.style.display = ''; };
    panel.querySelector('#pa-form').onsubmit = async ev => {
      ev.preventDefault();
      const ta = ev.target.querySelector('textarea'), b = ev.target.querySelector('button'), log = panel.querySelector('#pa-log');
      const q = ta.value.trim(); if (!q) return;
      const add = (cls, txt) => { const d = document.createElement('div'); d.className = 'pa-m ' + cls; d.textContent = txt; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; };
      if (!(typeof state !== 'undefined' && state.user)) { add('pa-a', x.login); return; }
      add('pa-u', q); ta.value = ''; b.disabled = true;
      const wait = add('pa-a', '…');
      try {
        const d = await api('/advisor/message', { body: { message: q, lang: L() } });
        wait.textContent = d.reply || x.err;
        if (typeof refreshMe === 'function') refreshMe();
      } catch (e) {
        const code = e && e.data && e.data.error;
        wait.textContent = code === 'no_credits' ? x.nocredit : x.err;
      } finally { b.disabled = false; log.scrollTop = log.scrollHeight; }
    };
  }
  btn.onclick = () => { paBuild(); panel.classList.add('open'); btn.style.display = 'none'; };
  paBuild();
  new MutationObserver(() => { const x = C[L()]; if (paBuilt !== L()) { const was = panel.classList.contains('open'); paBuilt = ''; paBuild(); if (was) panel.classList.add('open'); } }).observe(document.getElementById('nav') || document.body, { childList: true, subtree: false });
  run();
})();

// ===== Phase 1 UX: simple wording, credit cost, dashboard calm, exports, password reset =====
(function () {
  'use strict';
  const L = () => (typeof state !== 'undefined' && state.lang === 'en') ? 'en' : 'ar';
  const S = {
    ar: {
      emailOff: 'التنبيهات على إيميلك لسه مش شغّالة. كل تنبيهاتك بتوصلك هنا جوه الموقع، ومفيش حاجة بتضيع.',
      cost: 'تكلفة العملية دي: ١ رصيد', bal: 'رصيدك الحالي', zero: 'رصيدك خلص. رقّي باقتك عشان تكمل.', up: 'شوف الباقات',
      chip: 'رصيدك', board: 'إيه معنى الأدوار دي؟ المدير التنفيذي (CEO): الصورة الكبيرة والأولويات. المدير المالي (CFO): الفلوس والتكاليف والربح. مدير التسويق (CMO): العملاء والإعلانات. مدير التشغيل (COO): التنفيذ اليومي. كلهم مستشارين بالذكاء الاصطناعي، وبيدّوك توصيات بس.',
      roles: { CEO: 'المدير التنفيذي', CFO: 'المدير المالي', CMO: 'مدير التسويق', COO: 'مدير التشغيل' },
      pdf: 'حفظ PDF', xl: 'Excel', xlFin: 'تصدير Excel', exH: 'من المتصفح اختار "حفظ كـ PDF" في نافذة الطباعة.',
      forgot: 'نسيت كلمة السر؟', fTitle: 'استعادة كلمة السر', fHelp: 'اكتب إيميلك. طلبك هيوصل لإدارة الموقع، وهتبعتلك رابط جديد على واتساب أو تيليجرام. الرابط صالح ساعة واحدة ويشتغل مرة واحدة.',
      send: 'ابعت الطلب', fDone: 'تمام. لو الإيميل ده مسجل عندنا، طلبك وصل للإدارة وهتبعتلك رابط إعادة التعيين على واتساب أو تيليجرام. مفيش إيميل تلقائي بيتبعت.',
      rTitle: 'كلمة سر جديدة', pw: 'كلمة السر الجديدة (٨ حروف على الأقل)', pw2: 'أعد كتابتها', save: 'حفظ كلمة السر', mism: 'الكلمتين مش متطابقتين', short: 'كلمة السر لازم تكون ٨ حروف على الأقل',
      bad: 'الرابط ده منتهي أو اتستخدم قبل كده. اطلب رابط جديد.', ok: 'تم تغيير كلمة السر. سجّل دخولك بالجديدة.', login: 'تسجيل الدخول', back: 'رجوع',
      aTitle: 'طلبات استعادة كلمة السر', mk: 'إنشاء رابط', waiting: 'منتظر', made: 'الرابط اتعمل', cp: 'نسخ', aNote: 'ابعت الرابط للمستخدم بنفسك على واتساب أو تيليجرام. صالح ساعة ومرة واحدة.',
      vid: 'شاهد شرح الموقع (فيديو)', fin: 'المالية: ملخص', fHint: 'اضغط للعرض'
    },
    en: {
      emailOff: 'Email alerts are not switched on yet. All your alerts reach you here inside the site, nothing is lost.',
      cost: 'Cost of this action: 1 credit', bal: 'Your balance', zero: 'You are out of credits. Upgrade your plan to continue.', up: 'See plans',
      chip: 'Credits', board: 'What do these roles mean? CEO (chief executive): the big picture and priorities. CFO (chief financial officer): money, costs and profit. CMO (chief marketing officer): customers and marketing. COO (chief operating officer): day-to-day execution. They are AI advisors and give recommendations only.',
      roles: { CEO: 'chief executive', CFO: 'chief financial officer', CMO: 'chief marketing officer', COO: 'chief operating officer' },
      pdf: 'Save PDF', xl: 'Excel', xlFin: 'Export Excel', exH: 'In the print window choose "Save as PDF".',
      forgot: 'Forgot your password?', fTitle: 'Reset your password', fHelp: 'Enter your email. Your request goes to the site admin, who will send you a new link on WhatsApp or Telegram. The link works once and lasts one hour.',
      send: 'Send request', fDone: 'Done. If this email is registered, your request reached the admin and you will get a reset link on WhatsApp or Telegram. No automatic email is sent.',
      rTitle: 'New password', pw: 'New password (at least 8 characters)', pw2: 'Type it again', save: 'Save password', mism: 'The two passwords do not match', short: 'Password must be at least 8 characters',
      bad: 'This link has expired or was already used. Ask for a new one.', ok: 'Password changed. Log in with the new one.', login: 'Log in', back: 'Back',
      aTitle: 'Password reset requests', mk: 'Create link', waiting: 'waiting', made: 'link created', cp: 'Copy', aNote: 'Send the link to the user yourself on WhatsApp or Telegram. It lasts one hour and works once.',
      vid: 'Watch the site walkthrough (video)', fin: 'Finance summary', fHint: 'tap to open'
    }
  };
  const X = () => S[L()];
  const RAW = {
    ar: { modern: 'عصري', classic: 'كلاسيكي', arabic: 'عربي', low: 'منخفضة', medium: 'متوسطة', high: 'عالية', open: 'مفتوحة', closed: 'مغلقة', monthly: 'شهري', yearly: 'سنوي', income: 'إيراد', expense: 'مصروف', revenue: 'إيراد', expenses: 'مصروف' },
    en: { modern: 'Modern', classic: 'Classic', arabic: 'Arabic' }
  };
  const route = () => { const p = location.hash.replace(/^#\/?/, '').split('/'); return [p[0] || '', p[1] || '']; };
  const credits = () => (typeof state !== 'undefined' && state.user && typeof state.user.credits === 'number') ? state.user.credits : null;
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const css = document.createElement('style');
  css.textContent = '#cred-chip{display:inline-block;background:rgba(212,175,55,.15);border:1px solid var(--gold,#d4af37);color:var(--gold,#d4af37)!important;border-radius:999px;padding:2px 10px;font-weight:700;font-size:.85rem;white-space:nowrap}.cost-line{margin:12px 0 0;padding:8px 12px;border:1px dashed var(--border,#334);border-radius:8px;font-size:.88rem}.cost-line b{color:var(--gold,#d4af37)}.cost-line.zero{border-color:var(--bad,#e55);color:var(--bad,#e55)}.cost-line a{color:var(--gold,#d4af37)}.p1-det{margin:14px 0}.p1-det>summary{cursor:pointer;font-weight:700;padding:10px 14px;background:var(--card,#16213a);border:1px solid var(--border,#334);border-radius:10px;list-style:revert}.p1-det[open]>summary{margin-bottom:10px}.board-roles{font-size:.9rem;line-height:1.8;margin:10px 0}.p1-page{max-width:460px;margin:40px auto}.p1-ok{color:var(--ok,#4c9)}.p1-bad{color:var(--bad,#e55)}.p1-link{width:100%;direction:ltr;font-size:.8rem}@media(max-width:760px){body.p1-dash .start-here .start-card{padding:12px}body.p1-dash .start-here .start-card p,body.p1-dash .start-here .start-ico{display:none}body.p1-dash .start-here .start-card h3{margin:0 0 8px;font-size:1rem}body.p1-dash .start-here h2{font-size:1.1rem}body.p1-dash .start-here .grid{gap:10px}}';
  document.head.appendChild(css);

  // ---- exports ----
  function csvEsc(v) { v = String(v == null ? '' : v).replace(/\r?\n/g, ' ').trim(); return /[",;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function downloadCsv(name, rows) {
    const body = '\uFEFF' + rows.map(r => r.map(csvEsc).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/csv;charset=utf-8' }));
    a.download = name.replace(/[^\w\u0600-\u06FF-]+/g, '_').slice(0, 60) + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  window.abExportCsv = function () {
    const box = document.getElementById('result-box'); if (!box) return;
    const rows = []; let title = (state.lastResult && state.lastResult.title) || 'report';
    box.querySelectorAll('h1,h2,h3,h4,p,li,tr').forEach(el => {
      const tg = el.tagName;
      if (tg === 'TR') rows.push([...el.children].map(c => c.textContent.trim()));
      else if (tg === 'LI') rows.push(['', el.textContent.trim()]);
      else if (/^H/.test(tg)) { rows.push([]); rows.push([el.textContent.trim()]); }
      else if (!el.closest('table,li')) rows.push([el.textContent.trim()]);
    });
    downloadCsv(title, rows);
  };
  window.abExportPdf = function () {
    const box = document.getElementById('result-box'); if (!box) return;
    const title = (state.lastResult && state.lastResult.title) || 'EDARA | إدارة';
    const w = window.open('', '_blank');
    if (!w) { window.print(); return; }
    w.document.write('<!doctype html><html lang="' + L() + '" dir="' + (L() === 'ar' ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8"><title>' + E(title) + '</title><style>body{font-family:Tahoma,Arial,sans-serif;color:#111;margin:24px;line-height:1.7}h1,h2,h3{color:#0b1b3a}table{border-collapse:collapse;width:100%;margin:10px 0}td,th{border:1px solid #999;padding:6px;text-align:start}th{background:#eee}.hd{border-bottom:3px solid #d4af37;margin-bottom:14px;padding-bottom:6px;font-weight:700;color:#0b1b3a}</style></head><body><div class="hd">EDARA | إدارة</div><h1>' + E(title) + '</h1>' + box.innerHTML + '</body></html>');
    w.document.close(); w.focus(); setTimeout(() => { try { w.print(); } catch (e) {} }, 400);
  };
  async function financeCsv() {
    const d = await api('/finance').catch(() => ({ entries: [] }));
    const es = d.entries || []; if (!es.length) return;
    const keys = Object.keys(es[0]).filter(k => !/^(user_id|id)$/.test(k));
    downloadCsv('finance', [keys].concat(es.map(e => keys.map(k => e[k]))));
  }

  // ---- password reset pages ----
  function forgotPage() {
    const x = X();
    return '<div class="card p1-page"><h2>' + x.fTitle + '</h2><p class="muted">' + x.fHelp + '</p><form id="forgot-form"><input name="email" type="email" required placeholder="email@example.com"><div id="p1-msg" style="margin-top:10px"></div><button class="btn" style="margin-top:12px" type="submit">' + x.send + '</button></form><p style="margin-top:12px"><a href="#/login" style="color:var(--gold)">' + x.back + '</a></p></div>';
  }
  function resetPage(token) {
    const x = X();
    return '<div class="card p1-page"><h2>' + x.rTitle + '</h2><form id="reset-form" data-token="' + E(token) + '"><label>' + x.pw + '</label><input name="p1" type="password" minlength="8" required autocomplete="new-password"><label>' + x.pw2 + '</label><input name="p2" type="password" minlength="8" required autocomplete="new-password"><div id="p1-msg" style="margin-top:10px"></div><button class="btn" style="margin-top:12px" type="submit">' + x.save + '</button></form></div>';
  }
  try { routes['forgot'] = () => forgotPage(); routes['reset'] = (a) => resetPage(a || ''); } catch (e) {}
  document.addEventListener('submit', async ev => {
    const f = ev.target, x = X();
    if (f.id !== 'forgot-form' && f.id !== 'reset-form') return;
    ev.preventDefault();
    const msg = document.getElementById('p1-msg'), btn = f.querySelector('button'); btn.disabled = true;
    try {
      if (f.id === 'forgot-form') {
        await api('/auth/forgot', { body: { email: f.email.value.trim() } });
        f.innerHTML = '<p class="p1-ok">' + x.fDone + '</p>';
      } else {
        if (f.p1.value !== f.p2.value) { msg.innerHTML = '<span class="p1-bad">' + x.mism + '</span>'; return; }
        if (f.p1.value.length < 8) { msg.innerHTML = '<span class="p1-bad">' + x.short + '</span>'; return; }
        await api('/auth/reset', { body: { token: f.dataset.token, password: f.p1.value } });
        f.innerHTML = '<p class="p1-ok">' + x.ok + '</p><a class="btn" href="#/login">' + x.login + '</a>';
      }
    } catch (e) {
      const c = e && e.data && e.data.error;
      msg.innerHTML = '<span class="p1-bad">' + (c === 'invalid_token' ? x.bad : c === 'rate_limited' ? '⏳' : E(c || e.message)) + '</span>';
    } finally { btn.disabled = false; }
  });

  async function adminReset(app) {
    const x = X();
    if (app.querySelector('#reset-admin')) return;
    const holder = document.createElement('div'); holder.id = 'reset-admin';
    const tabs = app.querySelector('.tabs');
    if (!tabs) return;
    tabs.insertAdjacentElement('afterend', holder);
    let d; try { d = await api('/admin/reset-requests'); } catch (e) { holder.remove(); return; }
    const items = d.items || [];
    if (!items.length) { holder.remove(); return; }
    holder.innerHTML = '<div class="card" style="border-color:var(--gold,#d4af37)"><h3>🔑 ' + x.aTitle + '</h3><p class="muted" style="font-size:.85rem">' + x.aNote + '</p>' + items.map(i => '<div style="padding:8px 0;border-top:1px solid var(--border)" data-id="' + i.id + '"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><b dir="ltr">' + E(i.email) + '</b><span class="muted" style="font-size:.75rem">' + E(i.requested_at) + ' · ' + (i.state === 'waiting' ? x.waiting : x.made) + '</span><button class="btn sm" style="margin-inline-start:auto" data-mk="' + i.id + '">' + x.mk + '</button></div><div class="lk"></div></div>').join('') + '</div>';
    holder.querySelectorAll('[data-mk]').forEach(b => b.onclick = async () => {
      b.disabled = true;
      try {
        const r = await api('/admin/reset-requests/' + b.dataset.mk + '/link', { method: 'POST', body: {} });
        const url = location.origin + r.path;
        const box = b.closest('[data-id]').querySelector('.lk');
        box.innerHTML = '<input class="p1-link" readonly value="' + E(url) + '" style="margin-top:8px"><button class="btn ghost sm" style="margin-top:6px" type="button">' + x.cp + '</button>';
        const inp = box.querySelector('input'); inp.onfocus = () => inp.select();
        box.querySelector('button').onclick = () => { inp.select(); try { navigator.clipboard.writeText(url); } catch (e) { document.execCommand('copy'); } };
      } catch (e) { b.disabled = false; }
    });
  }

  // ---- the page patcher ----
  function patch() {
    const app = document.getElementById('app'), nav = document.getElementById('nav'); if (!app) return;
    const x = X(), [r, arg] = route(), c = credits();
    document.body.classList.toggle('p1-dash', r === 'dash');
    if (nav) { const bell = nav.querySelector('a[data-r="notifications"]'); if (bell && !bell.querySelector('.p1-bl')) bell.insertAdjacentHTML('beforeend', ' <span class="p1-bl">' + (L() === 'ar' ? 'الإشعارات' : 'Notifications') + '</span>'); }
    // credits chip
    if (nav) {
      const has = nav.querySelector('#cred-chip');
      if (c !== null && typeof state !== 'undefined' && state.user) {
        if (!has) { const a = document.createElement('a'); a.id = 'cred-chip'; a.href = '#/pricing'; nav.appendChild(a); }
        const chip = nav.querySelector('#cred-chip'), txt = x.chip + ': ' + c;
        if (chip.textContent !== txt) chip.textContent = txt;
      } else if (has) has.remove();
    }
    // credit cost line
    app.querySelectorAll('#gen-form,#board-form,#doc-form,#advisor-form').forEach(f => {
      let line = f.parentNode.querySelector('.cost-line[data-for="' + f.id + '"]');
      if (c === null) { if (line) line.remove(); return; }
      if (!line) {
        line = document.createElement('div'); line.className = 'cost-line'; line.dataset.for = f.id;
        const target = f.id === 'advisor-form' ? f : (f.querySelector('button[type=submit]') || f);
        if (f.id === 'advisor-form') f.insertAdjacentElement('beforebegin', line); else target.insertAdjacentElement('beforebegin', line);
      }
      const html = c < 1 ? x.zero + ' <a href="#/pricing">' + x.up + '</a>' : x.cost + ' · ' + x.bal + ': <b>' + c + '</b>';
      if (line.dataset.v !== html) { line.dataset.v = html; line.innerHTML = html; line.classList.toggle('zero', c < 1); }
    });
    // notifications wording
    if (r === 'notifications') app.querySelectorAll('.msg').forEach(m => { if (/smtp/i.test(m.textContent)) m.textContent = x.emailOff; });
    // raw option values
    app.querySelectorAll('select').forEach(sel => {
      const map = RAW[L()] || {};
      [...sel.options].forEach(o => { const k = o.value.toLowerCase(); if (map[k] && o.text.trim().toLowerCase() === k) o.text = map[k]; });
    });
    app.querySelectorAll('#gen-form label').forEach(lb => { if (/\((modern\/classic\/arabic)\)/.test(lb.textContent)) lb.textContent = lb.textContent.replace(/\s*\(modern\/classic\/arabic\)/, ''); });
    // board explanation
    if (r === 'board' && !app.querySelector('.board-roles')) {
      const p = app.querySelector('p.muted'); if (p) p.insertAdjacentHTML('afterend', '<div class="card board-roles">' + x.board + '</div>');
    }
    if (L() === 'ar') app.querySelectorAll('#result-box h3,#result-box h4,#result-box strong,#result-box h2').forEach(h => {
      if (h.dataset.role) return; const m = h.textContent.trim().match(/^(CEO|CFO|CMO|COO)\b/);
      if (m) { h.dataset.role = '1'; h.textContent = h.textContent.trim() + ' (' + x.roles[m[1]] + ')'; }
    });
    // export buttons
    const dl = app.querySelector('#result-box') && [...app.querySelectorAll('button')].find(b => /downloadResult/.test(b.getAttribute('onclick') || ''));
    if (dl && !dl.parentNode.querySelector('.exp-btn')) {
      dl.insertAdjacentHTML('afterend', '<button class="btn ghost sm exp-btn" onclick="abExportPdf()" title="' + E(x.exH) + '">📄 ' + x.pdf + '</button><button class="btn ghost sm exp-btn" onclick="abExportCsv()">📊 ' + x.xl + '</button>');
    }
    if (r === 'finance' && !app.querySelector('#fin-export')) {
      const h = app.querySelector('h2'); if (h) { const b = document.createElement('button'); b.id = 'fin-export'; b.className = 'btn ghost sm'; b.type = 'button'; b.textContent = '📊 ' + x.xlFin; b.onclick = financeCsv; h.insertAdjacentElement('afterend', b); }
    }
    // login: forgot link
    if (r === 'login') { const f = app.querySelector('#auth-form'); if (f && !f.querySelector('#forgot-link')) f.insertAdjacentHTML('beforeend', '<p style="margin-top:8px;font-size:.85rem"><a id="forgot-link" href="#/forgot" style="color:var(--gold)">' + x.forgot + '</a></p>'); }
    // admin reset requests
    if (r === 'admin' && (arg === '' || arg === 'users' || arg === 'stats')) adminReset(app);
    // dashboard: calmer
    if (r === 'dash') {
      const g = app.querySelector('#guide-video');
      if (g && !g.dataset.p1) { g.dataset.p1 = '1'; const h = g.querySelector('h3'); if (h) h.remove(); g.innerHTML = '<details><summary style="cursor:pointer;font-weight:700">🎬 ' + x.vid + '</summary><div style="margin-top:10px">' + g.innerHTML + '</div></details>'; }
      const fa = [...app.querySelectorAll('h2.section-title')].find(h => h.querySelector('a[href="#/finance"]'));
      if (fa && !fa.dataset.p1) {
        fa.dataset.p1 = '1'; const grid = fa.nextElementSibling;
        if (grid && grid.classList.contains('grid')) {
          const d = document.createElement('details'); d.className = 'p1-det';
          d.innerHTML = '<summary>💰 ' + x.fin + ' <span class="muted" style="font-weight:400;font-size:.8rem">(' + x.fHint + ')</span></summary>';
          fa.insertAdjacentElement('beforebegin', d); d.appendChild(fa); d.appendChild(grid);
        }
      }
    }
  }
  let busy = false;
  const go = () => { if (busy) return; busy = true; try { patch(); } catch (e) {} finally { setTimeout(() => { busy = false; }, 0); } };
  new MutationObserver(go).observe(document.getElementById('app'), { childList: true, subtree: true });
  new MutationObserver(go).observe(document.getElementById('nav'), { childList: true });
  window.addEventListener('hashchange', () => setTimeout(go, 80));
  setInterval(go, 1500);
  go();
})();


// ===== EDARA Workspace: goals section on the dashboard =====
(function () {
  'use strict';
  var ar = function () { return !(typeof state !== 'undefined' && state.lang === 'en'); };
  var T = {
    ar: { kick: 'EDARA Workspace', h: '🎯 أهدافي', ph: 'اكتب هدف (مثال: أول ١٠ عملاء)', add: 'إضافة هدف', none: 'مفيش أهداف لسه. ضيف أول هدف.', del: 'حذف', fail: 'حصلت مشكلة، حاول تاني.' },
    en: { kick: 'EDARA Workspace', h: '🎯 My goals', ph: 'Write a goal (e.g. first 10 customers)', add: 'Add goal', none: 'No goals yet. Add your first one.', del: 'Delete', fail: 'Something went wrong, try again.' }
  };
  var busy = false;
  function X() { return T[ar() ? 'ar' : 'en']; }
  function row(g) {
    var p = Math.max(0, Math.min(100, Number(g.progress) || 0));
    return '<div class="goal-row" data-id="' + g.id + '" style="padding:10px 0;border-bottom:1px solid var(--border)">' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="flex:1;min-width:140px">' + esc(g.title) + '</b>' +
      (g.due_date ? '<span class="muted" style="font-size:.75rem">' + esc(g.due_date) + '</span>' : '') +
      '<span class="badge ' + (p >= 100 ? 'ok' : 'gold') + '">' + p + '%</span></div>' +
      '<div style="height:8px;background:var(--panel2);border-radius:6px;margin:8px 0;overflow:hidden"><div style="height:100%;width:' + p + '%;background:linear-gradient(90deg,#f1cf7a,var(--gold))"></div></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
      [0, 25, 50, 75, 100].map(function (v) { return '<button type="button" class="btn ghost sm" data-gp="' + v + '">' + v + '%</button>'; }).join('') +
      '<button type="button" class="btn ghost sm" data-gd="1" style="margin-inline-start:auto">' + X().del + '</button></div></div>';
  }
  async function render(box) {
    var res;
    try { res = await api('/goals'); } catch (e) { return; }
    var list = (res && res.goals) || [];
    var x = X();
    box.innerHTML = '<h2 class="section-title">' + x.h + '</h2><div class="card">' +
      '<form id="goal-form" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><input name="title" required maxlength="200" placeholder="' + x.ph + '" style="flex:1;min-width:180px"><input name="due_date" type="date"><button class="btn sm" type="submit">' + x.add + '</button></form>' +
      '<div id="goal-msg"></div>' + (list.map(row).join('') || '<p class="muted">' + x.none + '</p>') + '</div>';
    box.querySelector('#goal-form').onsubmit = async function (ev) {
      ev.preventDefault(); if (busy) return; busy = true;
      var f = ev.target;
      try { await api('/goals', { body: { title: f.title.value, due_date: f.due_date.value || null } }); await render(box); }
      catch (e) { box.querySelector('#goal-msg').innerHTML = '<div class="msg error">' + x.fail + '</div>'; }
      busy = false;
    };
    box.onclick = async function (ev) {
      var b = ev.target.closest('button'); if (!b || busy) return;
      var r = b.closest('.goal-row'); if (!r) return;
      var id = r.getAttribute('data-id');
      busy = true;
      try {
        if (b.getAttribute('data-gp') != null) await api('/goals/' + id, { method: 'PUT', body: { progress: Number(b.getAttribute('data-gp')) } });
        else if (b.getAttribute('data-gd')) await api('/goals/' + id, { method: 'DELETE' });
        await render(box);
      } catch (e) { box.querySelector('#goal-msg').innerHTML = '<div class="msg error">' + x.fail + '</div>'; }
      busy = false;
    };
  }
  function go() {
    var app = document.getElementById('app'); if (!app) return;
    if (!/^#\/dash/.test(location.hash)) return;
    if (!app.querySelector('.toolbar') || app.querySelector('#goals-box')) return;
    var box = document.createElement('div'); box.id = 'goals-box';
    app.appendChild(box);
    var tb = app.querySelector('.toolbar');
    if (!app.querySelector('#ws-kick')) { var k = document.createElement('div'); k.id = 'ws-kick'; k.className = 'muted'; k.style.cssText = 'letter-spacing:.18em;font-size:.75rem;margin-bottom:4px;color:var(--gold)'; k.textContent = X().kick; tb.parentNode.insertBefore(k, tb); }
    render(box);
  }
  new MutationObserver(go).observe(document.getElementById('app'), { childList: true });
  window.addEventListener('hashchange', function () { setTimeout(go, 150); });
  go();
})();

// ===== EDARA Workspace: marketing + reports + account sections =====
(function () {
  function L() { return (typeof state !== 'undefined' && state.lang === 'en') ? 'en' : 'ar'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  var T = {
    ar: {
      mh: '📣 التسويق', msub: 'أدوات تسويق جاهزة، وكل اللي حفظته منها',
      rh: '📄 تقاريري', rsub: 'كل النتائج اللي حفظتها من الأدوات والدراسات',
      sh: '⚙️ الحساب والاشتراك', plan: 'الباقة', credits: 'رصيد الذكاء',
      lim: 'حدود الباقة', gen: 'توليد شهريًا', toolsn: 'أدوات شهريًا', projn: 'مشاريع',
      renew: 'تجديد / ترقية', cancel: 'طلب إلغاء', profile: 'بياناتي', pays: 'آخر المدفوعات',
      none: 'مفيش حاجة محفوظة لسه. ابدأ من الأدوات.', nopay: 'مفيش مدفوعات مسجلة.',
      status: 'الحالة', pending: 'قيد المراجعة', paid: 'مقبول', failed: 'مرفوض', refunded: 'مسترد',
      cancelNote: 'الإلغاء بالطلب: ابعت تذكرة من الدعم وبنوقف التجديد. مفيش خصم تلقائي ولا تجديد تلقائي.',
      open: 'افتح', fail: 'تعذّر تحميل بيانات هذا القسم.', creditsUnit: 'رصيد'
    },
    en: {
      mh: '📣 Marketing', msub: 'Ready marketing tools and everything you saved from them',
      rh: '📄 My reports', rsub: 'Every result you saved from tools and studies',
      sh: '⚙️ Account and subscription', plan: 'Plan', credits: 'AI credits',
      lim: 'Plan limits', gen: 'generations / month', toolsn: 'tools / month', projn: 'projects',
      renew: 'Renew / upgrade', cancel: 'Request cancellation', profile: 'My details', pays: 'Latest payments',
      none: 'Nothing saved yet. Start from the tools.', nopay: 'No payments recorded.',
      status: 'Status', pending: 'Under review', paid: 'Approved', failed: 'Rejected', refunded: 'Refunded',
      cancelNote: 'Cancellation is by request: open a support ticket and renewals stop. There is no automatic charge.',
      open: 'Open', fail: 'Could not load this section.', creditsUnit: 'credits'
    }
  };
  var MT = ['marketing-plan', 'ad-copy', 'social-content', 'content-calendar'];
  function X() { return T[L()]; }
  function nameOf(code) {
    try {
      var cat = (typeof state !== 'undefined' && state.catalog) ? state.catalog.tools : [];
      var t = (cat || []).find(function (x) { return x.code === code; });
      if (t) return L() === 'en' ? (t.name_en || t.code) : (t.name_ar || t.code);
    } catch (e) {}
    return code;
  }
  function statCls(s) { return s === 'paid' ? 'var(--ok)' : (s === 'failed' ? 'var(--bad)' : 'var(--muted)'); }
  function statusLabel(s) { var x = X(); return x[s] || s; }

  async function render(box) {
    var x = X(), saved = [], me = null, pays = [];
    try { var r1 = await api('/saved-tools'); saved = (r1 && r1.items) || []; } catch (e) {}
    try { me = await api('/auth/me'); } catch (e) {}
    try { var r3 = await api('/billing/payments'); pays = (r3 && r3.payments) || []; } catch (e) {}

    var mkt = saved.filter(function (s) { return MT.indexOf(s.tool_code) >= 0; });
    var mktCards = MT.map(function (code) {
      return '<div class="card"><h3>' + esc(nameOf(code)) + '</h3><a class="btn sm" href="#/tool/' + esc(code) + '">' + x.open + '</a></div>';
    }).join('');

    var mktSaved = mkt.slice(0, 5).map(function (s) {
      return '<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)">' +
        '<span>' + esc(s.title) + '</span><span class="muted" style="font-size:.72rem;margin-inline-start:auto">' + esc((s.created_at || '').slice(0, 10)) + '</span></div>';
    }).join('');

    var repSaved = saved.slice(0, 8).map(function (s) {
      return '<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)">' +
        '<span class="badge">' + esc(nameOf(s.tool_code)) + '</span><span>' + esc(s.title) + '</span>' +
        '<span class="muted" style="font-size:.72rem;margin-inline-start:auto">' + esc((s.created_at || '').slice(0, 10)) + '</span></div>';
    }).join('') || '<p class="muted">' + x.none + '</p>';

    var payRows = pays.slice(0, 3).map(function (p) {
      var nm = L() === 'en' ? (p.plan_name_en || '') : (p.plan_name_ar || '');
      return '<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);font-size:.85rem">' +
        '<span>' + esc(p.amount) + ' ' + esc(p.currency || '') + '</span><span class="muted">' + esc(nm) + '</span>' +
        '<span style="margin-inline-start:auto;color:' + statCls(p.status) + '">' + esc(statusLabel(p.status)) + '</span></div>';
    }).join('') || '<p class="muted">' + x.nopay + '</p>';

    var plan = (me && me.plan) || {};
    var planName = L() === 'en' ? (plan.name_en || plan.code || '—') : (plan.name_ar || plan.code || '—');

    box.innerHTML =
      '<h2 class="section-title">' + x.mh + '</h2>' +
      '<p class="muted" style="margin:-6px 0 10px;font-size:.85rem">' + x.msub + '</p>' +
      '<div class="grid cols4">' + mktCards + '</div>' +
      (mktSaved ? '<div class="card" style="margin-top:10px">' + mktSaved + '</div>' : '') +

      '<h2 class="section-title">' + x.rh + '</h2>' +
      '<p class="muted" style="margin:-6px 0 10px;font-size:.85rem">' + x.rsub + '</p>' +
      '<div class="card">' + repSaved + '</div>' +

      '<h2 class="section-title">' + x.sh + '</h2>' +
      '<div class="grid cols3">' +
      '<div class="card dash-stat"><div class="num">' + esc(planName) + '</div><div class="muted">' + x.plan + '</div></div>' +
      '<div class="card dash-stat"><div class="num">' + esc(me ? me.credits : '—') + '</div><div class="muted">' + x.credits + '</div></div>' +
      '<div class="card dash-stat"><div class="num" style="font-size:.95rem">' + esc(plan.generations_limit != null ? plan.generations_limit : '—') + ' / ' + esc(plan.tools_limit != null ? plan.tools_limit : '—') + ' / ' + esc(plan.projects_limit != null ? plan.projects_limit : '—') + '</div><div class="muted">' + x.lim + ': ' + x.gen + ' / ' + x.toolsn + ' / ' + x.projn + '</div></div>' +
      '</div>' +
      '<div class="card" style="margin-top:10px"><div class="muted" style="font-size:.8rem;margin-bottom:4px">' + x.pays + '</div>' + payRows + '</div>' +
      '<p class="muted" style="font-size:.8rem;margin:8px 0">' + x.cancelNote + '</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<a class="btn" href="#/pricing">' + x.renew + '</a>' +
      '<a class="btn ghost" href="#/support">' + x.cancel + '</a>' +
      '<a class="btn ghost" href="#/profile">' + x.profile + '</a>' +
      '</div>';
  }

  function go() {
    var app = document.getElementById('app'); if (!app) return;
    if (!/^#\/dash/.test(location.hash)) { var old = document.getElementById('ws-more-box'); if (old) old.remove(); return; }
    if (!app.querySelector('.toolbar')) return;
    if (app.querySelector('#ws-more-box')) return;
    var box = document.createElement('div'); box.id = 'ws-more-box';
    app.appendChild(box);
    render(box);
  }
  new MutationObserver(go).observe(document.getElementById('app'), { childList: true });
  window.addEventListener('hashchange', function () { setTimeout(go, 160); });
  go();
})();

// ===== EDARA Workspace: consolidated summary strip at the top of the dashboard =====
(function () {
  function L() { return (typeof state !== 'undefined' && state.lang === 'en') ? 'en' : 'ar'; }
  var T = {
    ar: { projects: 'مشاريع', tasks: 'مهام مفتوحة', goals: 'أهداف', avg: 'متوسط التقدم', net: 'صافي الربح', credits: 'رصيد', none: '—' },
    en: { projects: 'Projects', tasks: 'Open tasks', goals: 'Goals', avg: 'Avg progress', net: 'Net profit', credits: 'Credits', none: '—' }
  };
  function money(v, cur) {
    if (typeof fmtMoney === 'function') { try { return fmtMoney(v, cur); } catch (e) {} }
    return Number(v || 0).toLocaleString('en', { maximumFractionDigits: 2 }) + (cur ? ' ' + cur : '');
  }
  async function render(box) {
    var x = T[L()], projects = [], tasks = [], goals = [], fin = null, me = null;
    var r = await Promise.all([
      api('/projects').catch(function () { return { projects: [] }; }),
      api('/tasks').catch(function () { return { tasks: [] }; }),
      api('/goals').catch(function () { return { goals: [] }; }),
      api('/finance').catch(function () { return null; }),
      api('/auth/me').catch(function () { return null; })
    ]);
    projects = (r[0] && r[0].projects) || []; tasks = (r[1] && r[1].tasks) || []; goals = (r[2] && r[2].goals) || [];
    fin = r[3]; me = r[4];
    var openTasks = tasks.filter(function (t) { return !t.done; }).length;
    var avg = goals.length ? Math.round(goals.reduce(function (a, g) { return a + Number(g.progress || 0); }, 0) / goals.length) : 0;
    var net = (fin && fin.totals) ? fin.totals.net : 0;
    var cur = (me && me.currency) || (typeof state !== 'undefined' && state.user && state.user.currency) || '';
    function chip(label, val, color) {
      return '<div class="ws-sum-item"><div class="ws-sum-num"' + (color ? ' style="color:' + color + '"' : '') + '>' + val + '</div><div class="ws-sum-lbl">' + label + '</div></div>';
    }
    box.innerHTML = '<div class="ws-sum">' +
      chip(x.projects, projects.length) +
      chip(x.tasks, openTasks + (tasks.length ? ' / ' + tasks.length : '')) +
      chip(x.goals, goals.length + (goals.length ? ' · ' + avg + '%' : '')) +
      chip(x.net, money(net, cur), net >= 0 ? 'var(--ok)' : 'var(--bad)') +
      chip(x.credits, me ? me.credits : x.none) +
      '</div>';
  }
  function go() {
    var app = document.getElementById('app'); if (!app) return;
    var old = document.getElementById('ws-sum-box');
    if (!/^#\/dash/.test(location.hash)) { if (old) old.remove(); return; }
    if (!app.querySelector('.toolbar')) return;
    if (old) return;
    var box = document.createElement('div'); box.id = 'ws-sum-box';
    var first = app.firstElementChild;
    if (first) app.insertBefore(box, first); else app.appendChild(box);
    render(box);
  }
  new MutationObserver(go).observe(document.getElementById('app'), { childList: true });
  window.addEventListener('hashchange', function () { setTimeout(go, 160); });
  go();
})();

// ===== EDARA AI: Financial Assistant additions on the finance page =====
(function () {
  function L() { return (typeof state !== 'undefined' && state.lang === 'en') ? 'en' : 'ar'; }
  var T = {
    ar: {
      h: '🧮 المساعد المالي', sub: 'نقطة التعادل والهامش — أرقام تقديرية على أساس اللي بتكتبه، مش ضمان.',
      price: 'سعر البيع للوحدة', varCost: 'التكلفة المتغيرة للوحدة', fixed: 'التكاليف الثابتة شهريًا', qty: 'عدد الوحدات المتوقع',
      contrib: 'هامش المساهمة للوحدة', beUnits: 'نقطة التعادل (وحدات)', beRev: 'نقطة التعادل (قيمة)', profit: 'الربح المتوقع',
      margin: 'هامش صافي الربح', warn: 'سعر البيع لازم يكون أكبر من التكلفة المتغيرة عشان في نقطة تعادل.',
      empty: 'اكتب الأرقام فوق وهنحسبها لك على طول.', est: 'تقديري', month: 'على كل الإيرادات المسجلة'
    },
    en: {
      h: '🧮 Financial assistant', sub: 'Break-even and margin — estimates based on what you type, not a guarantee.',
      price: 'Selling price per unit', varCost: 'Variable cost per unit', fixed: 'Fixed costs per month', qty: 'Expected units',
      contrib: 'Contribution per unit', beUnits: 'Break-even (units)', beRev: 'Break-even (value)', profit: 'Expected profit',
      margin: 'Net profit margin', warn: 'Selling price must be above variable cost for a break-even point to exist.',
      empty: 'Fill the numbers above and we calculate it instantly.', est: 'estimate', month: 'over all recorded revenue'
    }
  };
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function fmt(n) { return Number(n || 0).toLocaleString('en', { maximumFractionDigits: 2 }); }
  function money(n, cur) { return (typeof fmtMoney === 'function') ? fmtMoney(n, cur) : fmt(n) + ' ' + (cur || ''); }

  async function render(box) {
    var x = T[L()];
    var cur = (typeof state !== 'undefined' && state.user && state.user.currency) || '';
    var fin = null;
    try { fin = await api('/finance'); } catch (e) {}
    var tl = (fin && fin.totals) || { revenue: 0, expenses: 0, net: 0 };
    var margin = tl.revenue > 0 ? (tl.net / tl.revenue) * 100 : null;

    box.innerHTML =
      '<h2 class="section-title">' + x.h + '</h2>' +
      '<p class="muted" style="margin:-6px 0 10px;font-size:.85rem">' + x.sub + '</p>' +
      '<div class="card" style="margin-bottom:12px"><div class="muted" style="font-size:.8rem">' + x.margin + ' (' + x.month + ')</div>' +
      '<div class="num" style="font-size:1.6rem;font-weight:800;color:var(--gold,#d4af37)">' + (margin == null ? '—' : fmt(margin) + '%') + '</div></div>' +
      '<div class="card"><div class="grid cols4" style="gap:10px">' +
      '<div><label>' + x.price + '</label><input id="fa-price" type="number" min="0" step="0.01" style="width:100%"></div>' +
      '<div><label>' + x.varCost + '</label><input id="fa-varcost" type="number" min="0" step="0.01" style="width:100%"></div>' +
      '<div><label>' + x.fixed + '</label><input id="fa-fixed" type="number" min="0" step="0.01" style="width:100%"></div>' +
      '<div><label>' + x.qty + '</label><input id="fa-qty" type="number" min="0" step="1" style="width:100%"></div>' +
      '</div><div id="fa-out" class="grid cols4" style="margin-top:12px"></div></div>';

    function cell(label, val, color) {
      return '<div class="card dash-stat"><div class="num"' + (color ? ' style="color:' + color + '"' : '') + '>' + val + '</div><div class="muted">' + label + '</div></div>';
    }
    function calc() {
      var p = num(box.querySelector('#fa-price').value),
          v = num(box.querySelector('#fa-varcost').value),
          f = num(box.querySelector('#fa-fixed').value),
          q = num(box.querySelector('#fa-qty').value),
          out = box.querySelector('#fa-out');
      if (!p && !v && !f) { out.innerHTML = '<p class="muted" style="grid-column:1/-1">' + x.empty + '</p>'; return; }
      var contrib = p - v;
      if (contrib <= 0) { out.innerHTML = '<div class="msg error" style="grid-column:1/-1">' + x.warn + '</div>'; return; }
      var beUnits = f / contrib, beRev = beUnits * p, profit = q * contrib - f;
      out.innerHTML =
        cell(x.contrib, money(contrib, cur)) +
        cell(x.beUnits, fmt(Math.ceil(beUnits))) +
        cell(x.beRev, money(beRev, cur)) +
        cell(x.profit, money(profit, cur), profit >= 0 ? 'var(--ok)' : 'var(--bad)');
    }
    ['#fa-price', '#fa-varcost', '#fa-fixed', '#fa-qty'].forEach(function (s) { box.querySelector(s).addEventListener('input', calc); });
    calc();
  }

  function go() {
    var app = document.getElementById('app'); if (!app) return;
    var old = document.getElementById('fa-box');
    if (!/^#\/finance/.test(location.hash)) { if (old) old.remove(); return; }
    if (!app.querySelector('.toolbar')) return;
    if (old) return;
    var box = document.createElement('div'); box.id = 'fa-box';
    var form = app.querySelector('#finance-form');
    if (form && form.parentNode) form.parentNode.insertBefore(box, form); else app.appendChild(box);
    render(box);
  }
  new MutationObserver(go).observe(document.getElementById('app'), { childList: true });
  window.addEventListener('hashchange', function () { setTimeout(go, 160); });
  go();
})();
