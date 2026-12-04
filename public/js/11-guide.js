// AUTO BUSINESS AI - site explainer video (landing, dashboard, #/guide)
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
    return '<section id="guide-video" class="card guide-card"><h3>' + x.t + '</h3><p class="muted">' + x.d + '</p><div class="guide-video"><video controls playsinline preload="metadata" poster="/media/5-guide-poster.jpg" src="/media/10-guide.webm">' + x.fallback + '</video></div></section>';
  }
  const D = {
    ar: { t: 'شاهد تجربة حقيقية بمشروع كامل', d: 'فيديو بيجرّب الأداة على مشروع حقيقي: مطبخ منزلي في الزقازيق. من التسجيل لحزمة الإطلاق ومجلس الإدارة والمالية والعملاء وعرض العمل. النتايج ظاهرة زي ما طلعت، ومكتوب جنب كل نتيجة هي من الذكاء الاصطناعي ولا من المحرك المحلي.' },
    en: { t: 'Watch a real project, start to finish', d: 'A video that tries the tool on a real project: a home kitchen in Zagazig. From sign-up to the launch pack, board, finance, CRM and a proposal. Results are shown as they appeared, labeled AI or local engine.' }
  };
  function demoCard() {
    const x = D[L()];
    return '<section id="demo-video" class="card guide-card"><h3>' + x.t + '</h3><p class="muted">' + x.d + '</p><div class="guide-video"><video controls playsinline preload="metadata" poster="/media/2-6-demo-poster.jpg" src="/media/1-12-demo.webm">' + T[L()].fallback + '</video></div></section>';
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
      const cur = state.user.currency || 'USD';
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
      if (!app.querySelector('#guide-video')) app.innerHTML = '<div class="toolbar"><h2>' + T[L()].page + '</h2></div>' + demoCard() + card(true);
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
  cs.textContent = '#pa-btn{position:fixed;bottom:16px;inset-inline-start:16px;z-index:9998;background:var(--gold,#d4af37);color:#111;border:0;border-radius:999px;padding:12px 18px;font-weight:700;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.4)}#pa-panel{position:fixed;bottom:16px;inset-inline-start:16px;z-index:9999;width:360px;max-width:calc(100vw - 24px);height:480px;max-height:calc(100vh - 32px);display:none;flex-direction:column;background:#0f172a;border:1px solid var(--gold,#d4af37);border-radius:14px;overflow:hidden;box-shadow:0 8px 28px rgba(0,0,0,.5)}#pa-panel.open{display:flex}#pa-head{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#0b1426;color:var(--gold,#d4af37);font-weight:700}#pa-head button{background:none;border:0;color:#fff;font-size:1.1rem;cursor:pointer}#pa-log{flex:1;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:8px}.pa-m{padding:8px 12px;border-radius:12px;font-size:.9rem;line-height:1.7;white-space:pre-wrap;max-width:90%}.pa-u{align-self:flex-start;background:#1e293b;color:#fff}.pa-a{align-self:flex-end;background:#14213d;color:#e8e8e8;border:1px solid #2a3a5c}#pa-note{font-size:.72rem;color:#94a3b8;padding:0 12px 6px}#pa-form{display:flex;gap:6px;padding:8px;border-top:1px solid #22304f}#pa-form textarea{flex:1;resize:none;height:44px;border-radius:8px;border:1px solid #2a3a5c;background:#111c33;color:#fff;padding:8px;font:inherit}#pa-form button{background:var(--gold,#d4af37);border:0;border-radius:8px;padding:0 14px;font-weight:700;cursor:pointer}@media(max-width:760px){#pa-panel{inset-inline-start:8px;bottom:8px;width:calc(100vw - 16px);height:70vh}}';
  document.head.appendChild(cs);
  const btn = document.createElement('button'); btn.id = 'pa-btn'; btn.type = 'button';
  const panel = document.createElement('div'); panel.id = 'pa-panel';
  document.body.appendChild(btn); document.body.appendChild(panel);
  let paBuilt = '';
  function paBuild() {
    const x = C[L()]; if (paBuilt === L()) return; paBuilt = L();
    btn.textContent = x.open;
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
