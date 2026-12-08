// Homepage EDARA brand film. Kept separate from the existing walkthrough player.
(function () {
  var MP4 = '/media/edara-ad-60s.mp4';
  var POSTER = '/media/edara-ad-poster.jpg';
  function lang() { return (typeof state !== 'undefined' && state.lang === 'en') ? 'en' : 'ar'; }
  function home() {
    var route = (location.hash || '#/').replace(/^#\/?/, '').split('/')[0];
    return route === '' || route === 'home';
  }
  function add() {
    var app = document.getElementById('app');
    if (!app || !home() || app.querySelector('#edara-ad')) return;
    var guide = app.querySelector('#guide-video');
    if (!guide) return;
    var en = lang() === 'en';
    guide.insertAdjacentHTML('afterend',
      '<section id="edara-ad" class="card edara-ad-card" aria-labelledby="edara-ad-title">' +
        '<h2 id="edara-ad-title">' + (en ? 'Meet EDARA' : 'اكتشف إدارة') + '</h2>' +
        '<p class="muted">' + (en ? 'A 60-second introduction to EDARA, with Arabic voice-over and English subtitles.' : 'فيديو تعريفي مدته دقيقة عن إدارة، بتعليق صوتي عربي وترجمة إنجليزية.') + '</p>' +
        '<div class="edara-ad-player"><video controls playsinline preload="none" poster="' + POSTER + '" width="1920" height="1080" aria-label="' + (en ? 'EDARA brand video' : 'الفيديو التعريفي بإدارة') + '">' +
          '<source src="' + MP4 + '" type="video/mp4">' +
          (en ? 'Your browser cannot play this video.' : 'المتصفح لا يدعم تشغيل الفيديو.') +
        '</video></div>' +
      '</section>');
  }
  var app = document.getElementById('app');
  if (!app) return;
  new MutationObserver(add).observe(app, { childList: true, subtree: true });
  window.addEventListener('hashchange', add);
  var toggle = document.getElementById('lang-toggle');
  if (toggle) toggle.addEventListener('click', function () { setTimeout(add, 120); });
  add();
})();
