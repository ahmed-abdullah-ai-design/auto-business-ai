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
  function apply() {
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
  run();
})();
