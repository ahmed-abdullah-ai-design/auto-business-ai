import { health, chat, speakAll, NARRATION_PAUSED } from './ai.js';
import { buildScriptPrompt, buildScenePrompt, parseJSONLoose, normalizeProject, normalizeScene, subtitleCues, toSRT } from './script.js';
import { ASPECTS, STYLES, buildTimeline, drawFrame, drawThumb, layout } from './render.js';
import { decodeBlob, buildMix, playFrom, audioCtx, concatBuffers, audioBufferToWav } from './audio.js';
import { exportVideo } from './export.js';
import { CONTENT_TYPES, VOICES, CAPS, PRICES_CHECKED } from './config.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const S = {
  step: 1,
  opts: { idea: '', type: 'shorts', style: 'cinematic', lang: 'ar', seconds: 30, aspect: '16:9', quality: '1080', voice: '' },
  project: { title: '', hook: '', cta: '', scenes: [] },
  buffers: {},
  tl: null,
  mix: null,
  busy: false,
  player: null,
  server: false,
  authNeeded: false,
};

function toast(msg, bad) {
  const el = document.createElement('div');
  el.className = 'toast' + (bad ? ' bad' : '');
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), bad ? 6500 : 3800);
}

function saveLocal() {
  try {
    localStorage.setItem('advs.state.v1', JSON.stringify({ opts: S.opts, project: S.project }));
  } catch (e) {}
}
function loadLocal() {
  try {
    const raw = localStorage.getItem('advs.state.v1');
    if (!raw) return;
    const d = JSON.parse(raw);
    if (d.opts) Object.assign(S.opts, d.opts);
    if (d.project && Array.isArray(d.project.scenes)) S.project = d.project;
  } catch (e) {}
}

function setStep(n) {
  S.step = n;
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('is-on', p.id === 'panel-' + n));
  document.querySelectorAll('.step').forEach(b => {
    const k = Number(b.dataset.step);
    b.classList.toggle('is-on', k === n);
    b.classList.toggle('is-done', k < n);
  });
  if (n === 4) { prepareStage(); }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- engine bar ---------- */
function engineBar() {
  const bar = $('engine-bar');
  const ok = S.server;
  const parts = [
    `<span class="pill"><i class="dot ${ok ? 'on' : ''}"></i> محرك الكتابة: ${ok ? 'متصل' : (S.authNeeded ? 'محتاج تسجيل دخول' : 'غير متصل')}</span>`,
    `<span class="pill"><i class="dot"></i> التعليق الصوتي: متوقف مؤقتًا</span>`,
    `<span class="pill"><i class="dot on"></i> الترجمة والتصدير: محلي</span>`,
    `<span class="pill"><i class="dot"></i> توليد مشاهد فيديو: غير متصل</span>`,
  ];
  bar.innerHTML = parts.join('');
  $('foot-engine').textContent = ok ? 'المحرك: Groq عبر المنصة · التصدير: المتصفح' : 'المحرك: غير متصل';
}

async function checkServer() {
  const h = await health();
  S.server = !!h.ok;
  S.authNeeded = !S.server && /auth_required/.test(h.error || '');
  engineBar();
  // The capability list is rendered at boot, before this resolves, so refresh it
  // once the real engine state is known.
  if (document.getElementById('caps-list')) renderCaps();
  return h;
}

/* ---------- options ---------- */
function fillSelects() {
  $('ctype').innerHTML = CONTENT_TYPES.map(t => `<option value="${t.id}">${esc(t.ar)}</option>`).join('');
  $('style').innerHTML = Object.entries(STYLES).map(([k, v]) => `<option value="${k}">${esc(v.name)}</option>`).join('');
  fillVoices();
  $('ctype').value = S.opts.type;
  $('style').value = S.opts.style;
  $('lang').value = S.opts.lang;
  $('dur').value = String(S.opts.seconds);
  $('aspect').value = S.opts.aspect;
  $('quality').value = S.opts.quality;
  $('idea').value = S.opts.idea;
}
function fillVoices() {
  const list = VOICES[S.opts.lang] || VOICES.ar;
  const cur = S.opts.voice || (list[0] && list[0].id) || '';
  $('voice').innerHTML = list.map(v => `<option value="${esc(v.id)}">${esc(v.label)}</option>`).join('');
  $('voice').value = list.some(v => v.id === cur) ? cur : (list[0] ? list[0].id : '');
  S.opts.voice = $('voice').value;
}
function readOpts() {
  S.opts.idea = $('idea').value.trim();
  S.opts.type = $('ctype').value;
  S.opts.style = $('style').value;
  S.opts.lang = $('lang').value;
  S.opts.seconds = Number($('dur').value) || 30;
  S.opts.aspect = $('aspect').value;
  S.opts.quality = $('quality').value;
  S.opts.voice = $('voice').value;
  saveLocal();
}

/* ---------- step 1 -> script ---------- */
async function makeScript() {
  readOpts();
  if (!S.opts.idea) { toast('اكتب الفكرة الأول', true); $('idea').focus(); return; }
  if (!S.server) { const h = await checkServer(); if (!S.server) { toast(h.error === 'auth_required' ? 'سجّل الدخول على المنصة الأول، وبعدها الاستوديو بيشتغل بمحرك Groq' : 'محرك الذكاء الاصطناعي مش متوصل على السيرفر', true); return; } }
  const btn = $('btn-script');
  btn.disabled = true;
  const hint = $('script-hint');
  hint.innerHTML = '<span class="spin"></span> بكتب السيناريو والمشاهد…';
  try {
    const msgs = buildScriptPrompt({
      idea: S.opts.idea, type: (CONTENT_TYPES.find(t => t.id === S.opts.type) || {}).ar || S.opts.type,
      style: (STYLES[S.opts.style] || {}).name || S.opts.style, seconds: S.opts.seconds,
      aspect: S.opts.aspect, lang: S.opts.lang,
    });
    const out = await chat(msgs, { model: 'openai/gpt-oss-120b', json: true, temperature: 0.75, maxTokens: 4096 });
    const raw = parseJSONLoose(out);
    const p = normalizeProject(raw, S.opts);
    S.project = { ...S.project, ...p };
    S.buffers = {};
    saveLocal();
    renderScenes();
    setStep(2);
    hint.textContent = '';
    toast('السيناريو جاهز: ' + p.scenes.length + ' مشهد');
  } catch (e) {
    hint.textContent = '';
    const d = e.detail || e.message || String(e);
    toast('السيناريو فشل: ' + d.slice(0, 160), true);
  } finally {
    btn.disabled = false;
  }
}

/* ---------- step 2: scenes ---------- */
function renderScenes() {
  $('vtitle').value = S.project.title || '';
  $('vhook').value = S.project.hook || '';
  $('vcta').value = S.project.cta || '';
  const wrap = $('scenes');
  const n = S.project.scenes.length;
  if (!n) { wrap.innerHTML = '<p class="muted">لسه مفيش مشاهد. ارجع للفكرة واكتب السيناريو.</p>'; $('scenes-sum').textContent = '—'; return; }
  wrap.innerHTML = S.project.scenes.map((s, i) => `
    <div class="scene" data-i="${i}">
      <div>
        <div class="thumb"><canvas data-thumb="${i}"></canvas></div>
        <div class="srow" style="margin-top:8px">
          <span class="tag">${esc(s.shot || 'لقطة')}</span>
          <span class="tag">${esc(s.camera || '')}</span>
        </div>
      </div>
      <div class="fields">
        <div class="num">مشهد ${i + 1} · ${s.sec || 5} ث</div>
        <label class="fld"><span>التعليق الصوتي</span><textarea data-f="narration" data-i="${i}">${esc(s.narration)}</textarea></label>
        <label class="fld"><span>العنوان على الشاشة</span><input type="text" data-f="on_screen" data-i="${i}" value="${esc(s.on_screen)}"></label>
        <details>
          <summary class="hint" style="cursor:pointer;margin-bottom:8px">تفاصيل الإخراج (وصف بصري، لقطة، كاميرا، إضاءة، صوت)</summary>
          <label class="fld"><span>الوصف البصري</span><textarea data-f="visual" data-i="${i}">${esc(s.visual)}</textarea></label>
          <div class="meta">
            <label class="fld"><span>نوع اللقطة</span><input type="text" data-f="shot" data-i="${i}" value="${esc(s.shot)}"></label>
            <label class="fld"><span>حركة الكاميرا</span><input type="text" data-f="camera" data-i="${i}" value="${esc(s.camera)}"></label>
            <label class="fld"><span>الإضاءة</span><input type="text" data-f="lighting" data-i="${i}" value="${esc(s.lighting)}"></label>
            <label class="fld"><span>مؤثرات صوتية</span><input type="text" data-f="sfx" data-i="${i}" value="${esc(s.sfx)}"></label>
            <label class="fld"><span>موسيقى</span><input type="text" data-f="music" data-i="${i}" value="${esc(s.music)}"></label>
            <label class="fld"><span>المدة (ث)</span><input type="text" data-f="sec" data-i="${i}" value="${esc(s.sec)}"></label>
          </div>
          <label class="fld"><span>ملاحظة لإعادة التوليد (اختياري)</span><input type="text" data-note="${i}" placeholder="مثال: خليها أقرب للمثال العملي"></label>
          <button class="btn ghost sm" data-act="regen" data-i="${i}">إعادة توليد المشهد</button>
        </details>
        <div class="srow">
          <button class="btn ghost sm" data-act="up" data-i="${i}">↑</button>
          <button class="btn ghost sm" data-act="down" data-i="${i}">↓</button>
          <button class="btn bad sm" data-act="del" data-i="${i}">حذف</button>
        </div>
      </div>
    </div>`).join('');

  wrap.querySelectorAll('canvas[data-thumb]').forEach(c => {
    const i = Number(c.dataset.thumb);
    drawThumb(c, S.project, S.project.scenes[i], i, n, 300, S.opts.aspect === '9:16' ? 300 : S.opts.aspect === '1:1' ? 240 : 169);
  });
  const sum = S.project.scenes.reduce((a, s) => a + (Number(s.sec) || 0), 0);
  $('scenes-sum').textContent = `${n} مشهد · ${sum} ث مخططة · ${S.project.scenes.reduce((a, s) => a + (s.narration || '').split(/\s+/).filter(Boolean).length, 0)} كلمة`;
}

function sceneFieldHandler(e) {
  const t = e.target;
  if (t.dataset && t.dataset.f) {
    const i = Number(t.dataset.i);
    const f = t.dataset.f;
    let v = t.value;
    if (f === 'sec') v = Number(v) || 5;
    S.project.scenes[i][f] = v;
    saveLocal();
    if (f === 'on_screen' || f === 'sec') {
      const c = document.querySelector(`canvas[data-thumb="${i}"]`);
      if (c) drawThumb(c, S.project, S.project.scenes[i], i, S.project.scenes.length, 300, S.opts.aspect === '9:16' ? 300 : S.opts.aspect === '1:1' ? 240 : 169);
    }
  }
}

async function sceneAction(act, i) {
  const scenes = S.project.scenes;
  if (act === 'del') { scenes.splice(i, 1); S.buffers = {}; renderScenes(); saveLocal(); return; }
  if (act === 'up' && i > 0) { [scenes[i - 1], scenes[i]] = [scenes[i], scenes[i - 1]]; S.buffers = {}; renderScenes(); saveLocal(); return; }
  if (act === 'down' && i < scenes.length - 1) { [scenes[i + 1], scenes[i]] = [scenes[i], scenes[i + 1]]; S.buffers = {}; renderScenes(); saveLocal(); return; }
  if (act === 'regen') {
    if (!S.server) { const h = await checkServer(); if (!S.server) { toast('سجّل الدخول الأول', true); return; } }
    const note = (document.querySelector(`input[data-note="${i}"]`) || {}).value || '';
    try {
      toast('بجدد المشهد…');
      const out = await chat(buildScenePrompt({
        idea: S.opts.idea, lang: S.opts.lang, note,
      }, S.project, i), { model: 'openai/gpt-oss-120b', json: true, temperature: 0.8, maxTokens: 1200 });
      const raw = parseJSONLoose(out);
      const sc = normalizeScene(raw, i);
      sc.id = scenes[i].id;
      scenes[i] = sc;
      delete S.buffers[i];
      renderScenes(); saveLocal();
      toast('المشهد اتجدد');
    } catch (e) {
      toast('إعادة التوليد فشلت: ' + String(e.detail || e.message || e).slice(0, 140), true);
    }
  }
}

/* ---------- step 3: voice ---------- */
function renderVoiceList() {
  const wrap = $('vlist');
  const n = S.project.scenes.length;
  if (!n) { wrap.innerHTML = '<p class="muted">لسه مفيش مشاهد.</p>'; return; }
  wrap.innerHTML = S.project.scenes.map((s, i) => {
    const b = S.buffers[i];
    return `<div class="vrow">
      <div class="n">${i + 1}</div>
      <div><div class="t">${esc((s.narration || '').slice(0, 90))}</div>
      ${b ? `<audio controls src="${b.url}"></audio>` : ''}</div>
      <div class="st ${b ? 'ok' : 'wait'}" data-vst="${i}">${b ? b.duration.toFixed(1) + ' ث' : 'مستني'}</div>
    </div>`;
  }).join('');
  renderSRT();
}
function currentTimeline() {
  return buildTimeline(S.project, (i) => {
    const b = S.buffers[i];
    return b ? Math.max(1.8, b.duration + 0.8) : (S.project.scenes[i].sec || 5);
  });
}
function renderSRT() {
  if (!S.project.scenes.length) { $('srt-preview').textContent = ''; return; }
  const tl = currentTimeline();
  const cues = [];
  tl.scenes.forEach(s => s.cues.forEach(c => cues.push({ start: c.start, end: c.end, text: c.text })));
  S.cues = cues;
  $('srt-preview').textContent = toSRT(cues).slice(0, 1400);
}

async function makeVoice() {
  if (NARRATION_PAUSED) { toast('التعليق الصوتي متوقف مؤقتًا. باقي الاستوديو شغال: السيناريو والستوري بورد والترجمة والتصدير.', true); return; }
  if (!S.server) { const h = await checkServer(); if (!S.server) { toast(h.error === 'auth_required' ? 'سجّل الدخول على المنصة الأول عشان التعليق الصوتي يشتغل' : 'محرك الصوت مش متوصل على السيرفر', true); return; } }
  const btn = $('btn-voice');
  btn.disabled = true;
  const lang = S.opts.lang;
  const list = VOICES[lang] || VOICES.ar;
  const voice = S.opts.voice || (list[0] && list[0].id);
  const model = (list.find(v => v.id === voice) || list[0] || {}).model || 'edge';
  let ok = 0;
  for (let i = 0; i < S.project.scenes.length; i++) {
    const st = document.querySelector(`[data-vst="${i}"]`);
    if (st) { st.className = 'st wait'; st.textContent = 'بيتولد…'; }
    try {
      const blobs = await speakAll(S.project.scenes[i].narration, { voice, model });
      const parts = [];
      for (const b of blobs) parts.push(await decodeBlob(b));
      const buf = concatBuffers(parts, 0.14);
      if (S.buffers[i] && S.buffers[i].url) URL.revokeObjectURL(S.buffers[i].url);
      S.buffers[i] = buf;
      buf.url = URL.createObjectURL(audioBufferToWav(buf));
      if (st) { st.className = 'st ok'; st.textContent = buf.duration.toFixed(1) + ' ث'; }
      ok++;
    } catch (e) {
      const d = String(e.detail || e.message || e);
      if (st) { st.className = 'st err'; st.textContent = 'فشل'; }
      toast('الصوت فشل في مشهد ' + (i + 1) + ': ' + d.slice(0, 180), true);
      break;
    }
  }
  renderVoiceList();
  btn.disabled = false;
  if (ok) toast('التعليق الصوتي جاهز لـ ' + ok + ' مشهد');
}

function playPreview() {
  if (S.player) { S.player.stop(); S.player = null; $('btn-play').textContent = '▶ اسمع'; $('btn-stop').disabled = true; return; }
  const tl = currentTimeline();
  S.player = playFrom(tl, S.buffers, 0, null, () => {
    S.player = null; $('btn-play').textContent = '▶ اسمع'; $('btn-stop').disabled = true;
  });
  $('btn-play').textContent = '⏸ إيقاف مؤقت';
  $('btn-stop').disabled = false;
}

/* ---------- step 4: stage + export ---------- */
function prepareStage() {
  const [W, H] = ASPECTS[S.opts.aspect] || ASPECTS['16:9'];
  const c = $('stage');
  c.width = W; c.height = H;
  S.tl = currentTimeline();
  drawFrame(c.getContext('2d'), W, H, S.project, S.tl, Math.min(S.tl.total - 0.001, (Number($('scrub').value) / 1000) * S.tl.total));
  $('tcode').textContent = '00:00.0 / ' + fmt(S.tl.total);
  renderBoard();
}
function fmt(s) {
  const m = Math.floor(s / 60), r = (s % 60).toFixed(1).padStart(4, '0');
  return String(m).padStart(2, '0') + ':' + r;
}
function renderBoard() {
  const n = S.project.scenes.length;
  $('board').innerHTML = S.project.scenes.map((s, i) => `
    <figure><canvas data-b="${i}"></canvas><figcaption>${i + 1}. ${esc((s.on_screen || s.narration || '').slice(0, 46))}</figcaption></figure>`).join('');
  document.querySelectorAll('canvas[data-b]').forEach(c => {
    const i = Number(c.dataset.b);
    drawThumb(c, S.project, S.project.scenes[i], i, n, 300, S.opts.aspect === '9:16' ? 300 : S.opts.aspect === '1:1' ? 240 : 169);
  });
}
function scrubTo(v) {
  if (!S.tl) S.tl = currentTimeline();
  const [W, H] = ASPECTS[S.opts.aspect] || ASPECTS['16:9'];
  const t = clamp((v / 1000) * S.tl.total, 0, S.tl.total - 0.001);
  drawFrame($('stage').getContext('2d'), W, H, S.project, S.tl, t);
  $('tcode').textContent = fmt(t) + ' / ' + fmt(S.tl.total);
}
async function doExport() {
  if (!S.project.scenes.length) { toast('مفيش مشاهد للتصدير', true); return; }
  const btn = $('btn-export');
  btn.disabled = true;
  $('export-hint').innerHTML = '<span class="spin"></span> بجهز الصوت…';
  $('export-bar').classList.add('on');
  const [W, H] = ASPECTS[S.opts.aspect] || ASPECTS['16:9'];
  const canvas = $('stage');
  canvas.width = W; canvas.height = H;
  S.tl = currentTimeline();
  try {
    let mix = null;
    const haveAudio = Object.keys(S.buffers).length > 0;
    if (haveAudio) {
      $('export-hint').textContent = 'بمكس الصوت…';
      mix = await buildMix(S.tl, S.buffers);
    }
    $('export-hint').textContent = 'برندر الفيديو…';
    const res = await exportVideo({
      canvas, W, H, project: S.project, tl: S.tl, mix, quality: S.opts.quality,
      onProgress: (p, msg) => {
        $('export-bar').firstElementChild.style.width = Math.round(p * 100) + '%';
        $('export-hint').textContent = msg || '';
      },
    });
    const url = URL.createObjectURL(res.blob);
    const name = 'video-' + new Date().toISOString().slice(0, 10) + '-' + Date.now().toString(36) + '.' + res.ext;
    const mb = (res.blob.size / 1048576).toFixed(1);
    $('export-done').innerHTML = `
      <div>تم التصدير: <b>${mb} ميجا</b> · ${S.tl.total.toFixed(1)} ثانية · ${W}×${H} · ${esc(res.engine)}</div>
      <a class="btn primary" style="margin-top:10px;display:inline-flex" href="${url}" download="${name}">تنزيل الفيديو (${res.ext.toUpperCase()})</a>
      <video controls src="${url}" playsinline></video>`;
    $('export-hint').textContent = '';
    toast('الفيديو جاهز');
  } catch (e) {
    $('export-hint').textContent = '';
    toast('التصدير فشل: ' + String(e.message || e).slice(0, 200), true);
  } finally {
    btn.disabled = false;
    setTimeout(() => $('export-bar').classList.remove('on'), 900);
  }
}

/* ---------- modals ---------- */
function renderCaps() {
  const k = S.server;
  const rows = CAPS.map(c => {
    const live = c.status === 'live' && (c.needsKey ? k : true);
    const ic = live ? '✅' : (c.status === 'live' ? '⚠️' : '⛔');
    const state = live ? 'متصل وشغال' : (c.status === 'live' ? 'محتاج تسجيل دخول' : 'غير متصل');
    return `<div class="cap"><div class="ic">${ic}</div>
      <div><b>${esc(c.ar)}</b><div class="d">${esc(c.detail)}</div></div>
      <div class="p">${esc(state)}${c.price ? `<s>${esc(c.price)}</s>` : ''}</div></div>`;
  }).join('');
  $('caps-list').innerHTML = rows + `<p class="hint" style="margin-top:12px">أسعار الخدمات غير المتصلة مأخوذة من صفحات الأسعار الرسمية في ${esc(PRICES_CHECKED)}، وبتتغير من الخدمة نفسها.</p>`;
}

/* ---------- wiring ---------- */
function wire() {
  document.querySelectorAll('.step').forEach(b => b.addEventListener('click', () => {
    const n = Number(b.dataset.step);
    if (n >= 2 && !S.project.scenes.length) { toast('اكتب السيناريو الأول', true); return; }
    setStep(n);
  }));
  $('btn-caps').addEventListener('click', () => { renderCaps(); $('modal-caps').hidden = false; });
  $('btn-caps-close').addEventListener('click', () => { $('modal-caps').hidden = true; });
  document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', (e) => { if (e.target === m) m.hidden = true; }));

  $('lang').addEventListener('change', () => { readOpts(); fillVoices(); });
  ['ctype', 'style', 'dur', 'aspect', 'quality', 'voice'].forEach(id => $(id).addEventListener('change', readOpts));
  $('idea').addEventListener('input', readOpts);

  $('btn-script').addEventListener('click', makeScript);
  $('btn-back-1').addEventListener('click', () => setStep(1));
  $('btn-to-voice').addEventListener('click', () => { setStep(3); renderVoiceList(); });
  $('btn-add-scene').addEventListener('click', () => {
    S.project.scenes.push(normalizeScene({ narration: 'مشهد جديد', on_screen: '', sec: 5 }, S.project.scenes.length));
    renderScenes(); saveLocal();
  });
  $('scenes').addEventListener('input', sceneFieldHandler);
  $('scenes').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (b) sceneAction(b.dataset.act, Number(b.dataset.i));
  });
  ['vtitle', 'vhook', 'vcta'].forEach((id) => $(id).addEventListener('input', () => {
    S.project[{ vtitle: 'title', vhook: 'hook', vcta: 'cta' }[id]] = $(id).value;
    saveLocal();
  }));

  $('btn-voice').addEventListener('click', makeVoice);
  $('btn-play').addEventListener('click', playPreview);
  $('btn-stop').addEventListener('click', () => { if (S.player) { S.player.stop(); S.player = null; } $('btn-play').textContent = '▶ اسمع'; $('btn-stop').disabled = true; });
  $('btn-back-2').addEventListener('click', () => setStep(2));
  $('btn-to-export').addEventListener('click', () => setStep(4));
  $('btn-back-3').addEventListener('click', () => setStep(3));
  $('btn-srt').addEventListener('click', () => {
    if (!S.cues || !S.cues.length) renderSRT();
    const srt = toSRT(S.cues || []);
    const url = URL.createObjectURL(new Blob([srt], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'subtitles.srt'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  });
  $('scrub').addEventListener('input', (e) => scrubTo(Number(e.target.value)));
  $('btn-prev-play').addEventListener('click', async () => {
    if (S.player) { S.player.stop(); S.player = null; $('btn-prev-play').textContent = '▶ معاينة'; return; }
    const tl = currentTimeline();
    S.tl = tl;
    const [W, H] = ASPECTS[S.opts.aspect] || ASPECTS['16:9'];
    const c = $('stage'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    S.player = playFrom(tl, S.buffers, 0, (t) => {
      drawFrame(ctx, W, H, S.project, tl, t);
      $('scrub').value = String(Math.round((t / tl.total) * 1000));
      $('tcode').textContent = fmt(t) + ' / ' + fmt(tl.total);
    }, () => { S.player = null; $('btn-prev-play').textContent = '▶ معاينة'; });
    $('btn-prev-play').textContent = '⏸ إيقاف';
  });
  $('btn-export').addEventListener('click', doExport);
}

async function boot() {
  try {
    await Promise.all([
      document.fonts.load('900 100px Cairo'), document.fonts.load('700 100px Cairo'),
      document.fonts.load('600 100px Cairo'), document.fonts.load('400 100px Cairo'),
    ]);
  } catch (e) {}
  loadLocal();
  fillSelects();
  engineBar();
  wire();
  checkServer();
  renderCaps();
  if (S.project.scenes.length) { renderScenes(); renderVoiceList(); }
  $('honest-1').innerHTML = `<b>بصراحة:</b> السيناريو بيشتغل على Groq من خلال المنصة، من غير أي مفتاح في المتصفح. التعليق الصوتي متوقف مؤقتًا، مش شغال. توليد مشاهد فيديو حقيقية (Runway / Kling / Veo) لسه غير متصل، ومكتوب سعره في "الخدمات المتصلة". اللي بيتصدّر النهاردة فيديو مبني على مشاهد متحركة وطباعة وحركة كاميرا، من غير صوت، مش لقطات مولّدة.`;
  $('honest-4').innerHTML = `<b>ملاحظة:</b> التصدير بيحصل في المتصفح، مش على سيرفر. الفيديو بيطلع من غير صوت ومن غير موسيقى خلفية: التعليق الصوتي متوقف مؤقتًا، والموسيقى مش متصلة لحد ما توصّل خدمة موسيقى مرخّصة.`;
}
boot();
