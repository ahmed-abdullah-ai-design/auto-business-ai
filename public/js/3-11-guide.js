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
    return '<section id="demo-video" class="card guide-card"><h3>' + x.t + '</h3><p class="muted">' + x.d + '</p><div class="guide-video"><video controls playsinline preload="metadata" poster="/media/6-demo-poster.jpg" src="/media/12-demo.webm">' + T[L()].fallback + '</video></div></section>';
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
  function apply() {
    hints();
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
  run();
})();
