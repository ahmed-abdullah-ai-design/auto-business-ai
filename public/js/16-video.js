// EDARA | إدارة - site walkthrough video (Arabic). Restores the video block that used to be hidden.
(function () {
  var MP4 = '/media/2-EDARA-demo-95s-ar.mp4';
  var POSTER = '/media/1-EDARA-demo-thumbnail-ar.png';
  var T = {
    ar: {
      t: 'شاهد شرح الموقع كامل',
      d: 'فيديو 95 ثانية يمشي معاك على أهم أقسام الموقع: الأدوات، المستشار، المالية، العملاء، المستندات، المجلس، المساحات والأسعار. التعليق والترجمة بالعربي.',
      note: 'المدة 95 ثانية. كل الأرقام والنتائج اللي في الفيديو تقديرات للتوضيح، مش وعود بنتائج.',
      fb: 'المتصفح لا يدعم تشغيل الفيديو.'
    },
    en: {
      t: 'Watch the full site walkthrough',
      d: 'A 95-second video covering the main sections: tools, advisor, finance, CRM, documents, board, workspaces and pricing. Arabic narration with Arabic subtitles.',
      note: '95 seconds. Every number and result shown in the video is an illustrative estimate, not a promise.',
      fb: 'Your browser cannot play this video.'
    }
  };
  function lang() { return (typeof state !== 'undefined' && state.lang === 'en') ? 'en' : 'ar'; }
  function html() {
    var x = T[lang()];
    return '<section id="guide-video" class="card guide-card" data-lang="' + lang() + '">' +
      '<h3>' + x.t + '</h3>' +
      '<p class="muted">' + x.d + '</p>' +
      '<div class="guide-video"><video controls playsinline preload="none" poster="' + POSTER + '" width="1920" height="1080"><source src="' + MP4 + '" type="video/mp4">' + x.fb + '</video></div>' +
      '<p class="muted" style="margin:8px 0 0;font-size:.85rem">' + x.note + '</p>' +
      '</section>';
  }
  function route() { var h = (location.hash || '#/').replace(/^#\/?/, ''); return h.split('/')[0]; }
  function place() {
    var app = document.getElementById('app'); if (!app) return;
    var cur = app.querySelector('#guide-video');
    if (cur && cur.getAttribute('data-lang') !== lang()) { cur.parentNode.removeChild(cur); cur = null; }
    if (cur) return;
    var r = route();
    if (r === 'guide') { app.insertAdjacentHTML('beforeend', html()); return; }
    if (r === '' || r === 'home') {
      var hero = app.querySelector('.hero');
      if (hero) { hero.insertAdjacentHTML('afterend', html()); return; }
      if (app.firstElementChild) { app.firstElementChild.insertAdjacentHTML('afterend', html()); return; }
      app.insertAdjacentHTML('beforeend', html()); return;
    }
    if (r === 'dash' && app.firstElementChild) { app.firstElementChild.insertAdjacentHTML('afterend', html()); }
  }
  var busy = false;
  function run() { if (busy) return; busy = true; try { place(); } catch (e) {} finally { setTimeout(function () { busy = false; }, 0); } }
  var app = document.getElementById('app');
  if (app) new MutationObserver(run).observe(app, { childList: true });
  var lt = document.getElementById('lang-toggle');
  if (lt) lt.addEventListener('click', function () { setTimeout(run, 120); });
  window.addEventListener('hashchange', function () { setTimeout(run, 80); });
  run();
})();
