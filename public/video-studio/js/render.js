// Deterministic frame renderer: the same function draws preview and export.
import { subtitleCues } from './script.js';

export const ASPECTS = { '16:9': [1920, 1080], '9:16': [1080, 1920], '1:1': [1080, 1080] };

export const STYLES = {
  cinematic:  { name: 'سينمائي', bg1: '#050C18', bg2: '#0B1B33', glow: '233,185,73', accent: '#E9B949', text: '#F4F7FC', grain: .07, letterbox: true,  motion: 1.0, ring: true },
  documentary:{ name: 'وثائقي', bg1: '#071120', bg2: '#0E2238', glow: '150,190,235', accent: '#8FB6E8', text: '#EFF5FC', grain: .05, letterbox: false, motion: .7, ring: false },
  educational:{ name: 'تعليمي', bg1: '#081627', bg2: '#10263F', glow: '233,185,73', accent: '#E9B949', text: '#F5F8FD', grain: .03, letterbox: false, motion: .6, ring: false, panel: true },
  energetic:  { name: 'حماسي', bg1: '#0A0E1E', bg2: '#141C36', glow: '255,138,76', accent: '#FF9C5B', text: '#FFFFFF', grain: .08, letterbox: false, motion: 1.5, ring: true },
  minimal:    { name: 'بسيط', bg1: '#070F1C', bg2: '#0A1626', glow: '233,185,73', accent: '#E9B949', text: '#FFFFFF', grain: .02, letterbox: false, motion: .45, ring: false },
};

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (p) => 1 - Math.pow(1 - clamp(p), 3);
const easeInOut = (p) => { p = clamp(p); return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; };

let grainTile = null;
function makeGrain() {
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const g = c.getContext('2d');
  const img = g.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 200 + Math.random() * 55;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = Math.random() * 26;
  }
  g.putImageData(img, 0, 0);
  return c;
}

export function layout(W, H) {
  const portrait = H > W * 1.2;
  const square = Math.abs(H - W) < 40;
  const pad = Math.round(W * (portrait ? .085 : .075));
  const headSize = Math.round(portrait ? W * .088 : (square ? W * .072 : H * .082));
  const subSize = Math.round(headSize * .40);
  const brandSize = Math.round(headSize * .24);
  const idxSize = Math.round(headSize * .26);
  const bar = Math.max(4, Math.round(H * .006));
  return { portrait, square, pad, headSize, subSize, brandSize, idxSize, bar };
}

function wrap(ctx, text, maxWidth, maxLines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width <= maxWidth || !cur) cur = test;
    else { lines.push(cur); cur = w; if (lines.length === maxLines) break; }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bg(ctx, W, H, S, t, seed) {
  const g = ctx.createLinearGradient(0, 0, W * .35, H);
  g.addColorStop(0, S.bg1); g.addColorStop(1, S.bg2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // drifting glow
  const gx = W * (0.72 + 0.08 * Math.sin(t * 0.22 + seed));
  const gy = H * (0.26 + 0.06 * Math.cos(t * 0.17 + seed * 1.7));
  const rad = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(W, H) * .62);
  rad.addColorStop(0, `rgba(${S.glow},.20)`);
  rad.addColorStop(.45, `rgba(${S.glow},.06)`);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad; ctx.fillRect(0, 0, W, H);

  // faint grid
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.035)';
  ctx.lineWidth = Math.max(1, W / 1600);
  const step = Math.round(W / 14);
  const off = (t * 6) % step;
  for (let x = -step; x < W + step; x += step) {
    ctx.beginPath(); ctx.moveTo(x + off, 0); ctx.lineTo(x + off, H); ctx.stroke();
  }
  for (let y = -step; y < H + step; y += step) {
    ctx.beginPath(); ctx.moveTo(0, y + off); ctx.lineTo(W, y + off); ctx.stroke();
  }
  ctx.restore();

  // vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .78);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);

  if (!grainTile) grainTile = makeGrain();
  ctx.save();
  ctx.globalAlpha = S.grain;
  const ox = (Math.random() * 160) | 0, oy = (Math.random() * 160) | 0;
  for (let x = -160; x < W + 160; x += 160) for (let y = -160; y < H + 160; y += 160) ctx.drawImage(grainTile, x + ox, y + oy);
  ctx.restore();
}

function brand(ctx, W, H, L, S, title) {
  ctx.save();
  ctx.textAlign = 'right'; ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.font = `700 ${L.brandSize}px Cairo, sans-serif`;
  ctx.fillText('أحمد ديجيتال', W - L.pad, L.pad * .72);
  if (title) {
    ctx.fillStyle = `rgba(${S.glow},.55)`;
    ctx.font = `600 ${Math.round(L.brandSize * .82)}px Cairo, sans-serif`;
    const t = title.length > 42 ? title.slice(0, 40) + '…' : title;
    ctx.fillText(t, W - L.pad, L.pad * .72 + L.brandSize * 1.5);
  }
  ctx.restore();
}

function subtitle(ctx, W, H, L, S, text) {
  if (!text) return;
  const lines = String(text).split('\n').slice(0, 2);
  const size = L.subSize;
  ctx.save();
  ctx.font = `700 ${size}px Cairo, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const maxW = W - L.pad * 2;
  const lineH = size * 1.42;
  const blockH = lines.length * lineH;
  const baseY = H - L.pad * 1.05 - L.bar * 3 - (lines.length - 1) * lineH;

  // scrim
  const sc = ctx.createLinearGradient(0, baseY - blockH - size, 0, H);
  sc.addColorStop(0, 'rgba(3,8,17,0)');
  sc.addColorStop(.45, 'rgba(3,8,17,.55)');
  sc.addColorStop(1, 'rgba(3,8,17,.82)');
  ctx.fillStyle = sc;
  ctx.fillRect(0, baseY - blockH - size * .8, W, blockH + size * 2.6);

  lines.forEach((ln, i) => {
    const y = baseY - (lines.length - 1 - i) * lineH;
    ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = size * .5;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(ln, W / 2, y, maxW);
  });
  ctx.restore();
}

function progress(ctx, W, H, L, S, p) {
  const h = L.bar;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,.10)';
  ctx.fillRect(0, H - h, W, h);
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, S.accent); g.addColorStop(1, '#F6D27A');
  ctx.fillStyle = g;
  ctx.fillRect(0, H - h, W * clamp(p), h);
  ctx.restore();
}

function letterbox(ctx, W, H) {
  const h = Math.round(H * .055);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h);
}

function headline(ctx, W, H, L, S, text, p, dir = 'right') {
  const size = L.headSize;
  ctx.save();
  ctx.font = `900 ${size}px Cairo, sans-serif`;
  ctx.textAlign = dir; ctx.textBaseline = 'alphabetic';
  const maxW = W - L.pad * 2 - (L.portrait ? 0 : W * .05);
  const lines = wrap(ctx, text, maxW, 3);
  const lineH = size * 1.18;
  const startY = H * (L.portrait ? .46 : .44) - (lines.length - 1) * lineH * .5;
  const reveal = easeOut(clamp((p - .06) / .42));
  lines.forEach((ln, i) => {
    const w = ctx.measureText(ln).width;
    const y = startY + i * lineH;
    const x = dir === 'right' ? W - L.pad : L.pad;
    const rise = (1 - reveal) * size * .30 + i * 3;
    ctx.save();
    ctx.beginPath();
    const clipW = w * reveal;
    if (dir === 'right') ctx.rect(x - clipW, y - size * 1.15, clipW, size * 1.6);
    else ctx.rect(x, y - size * 1.15, clipW, size * 1.6);
    ctx.clip();
    ctx.fillStyle = S.text;
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = size * .35;
    ctx.fillText(ln, x, y + rise);
    ctx.restore();
  });
  // gold rule under the headline
  const rp = easeInOut(clamp((p - .38) / .5));
  if (rp > 0) {
    const rw = Math.min(W - L.pad * 2, size * 4.2) * rp;
    const ry = startY + (lines.length - 1) * lineH + size * .52;
    ctx.fillStyle = S.accent;
    const x0 = dir === 'right' ? W - L.pad - rw : L.pad;
    ctx.fillRect(x0, ry, rw, Math.max(3, Math.round(size * .055)));
  }
  ctx.restore();
}

function ring(ctx, W, H, L, S, t, seed) {
  if (!S.ring) return;
  const r = Math.min(W, H) * (.30 + .02 * Math.sin(t * .5 + seed));
  const cx = L.portrait ? W * .5 : W * .27;
  const cy = H * .40;
  ctx.save();
  ctx.strokeStyle = `rgba(${S.glow},.16)`;
  ctx.lineWidth = Math.max(2, W * .0016);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = `rgba(${S.glow},.09)`;
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.18, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function sceneIndex(ctx, W, H, L, S, i, n) {
  ctx.save();
  ctx.direction = 'ltr'; // keep "01 / 05" from being reordered by bidi
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillStyle = S.accent;
  ctx.font = `800 ${L.idxSize}px Cairo, sans-serif`;
  const pad2 = (v) => String(v).padStart(2, '0');
  ctx.fillText(`${pad2(i + 1)} / ${pad2(n)}`, L.pad, L.pad * .72);
  ctx.restore();
}

function drawIntro(ctx, W, H, L, S, p, project) {
  bg(ctx, W, H, S, p * 2.4, 1.3);
  if (S.letterbox) letterbox(ctx, W, H);
  brand(ctx, W, H, L, S, '');
  const size = Math.round(L.headSize * 1.06);
  ctx.save();
  ctx.font = `900 ${size}px Cairo, sans-serif`;
  ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  const lines = wrap(ctx, project.hook || project.title, W - L.pad * 2, 3);
  const lineH = size * 1.16;
  const startY = H * .52 - (lines.length - 1) * lineH * .5;
  const rev = easeOut(clamp((p - .04) / .3));
  lines.forEach((ln, i) => {
    const w = ctx.measureText(ln).width;
    const y = startY + i * lineH;
    ctx.save();
    ctx.beginPath(); ctx.rect(W - L.pad - w * rev, y - size * 1.1, w * rev, size * 1.5); ctx.clip();
    ctx.fillStyle = S.text;
    ctx.fillText(ln, W - L.pad, y + (1 - rev) * size * .18);
    ctx.restore();
  });
  const rp = easeInOut(clamp((p - .28) / .34));
  ctx.fillStyle = S.accent;
  ctx.fillRect(W - L.pad - Math.min(W - L.pad * 2, size * 5) * rp, startY + (lines.length - 1) * lineH + size * .5, Math.min(W - L.pad * 2, size * 5) * rp, Math.max(4, size * .05));
  if (project.title && p > .35) {
    ctx.globalAlpha = clamp((p - .35) / .3);
    ctx.fillStyle = 'rgba(255,255,255,.66)';
    ctx.font = `600 ${Math.round(L.brandSize * 1.05)}px Cairo, sans-serif`;
    ctx.fillText(project.title.slice(0, 60), W - L.pad, startY + (lines.length - 1) * lineH + size * 1.25);
  }
  ctx.restore();
}

function drawScene(ctx, W, H, L, S, p, scene, i, n, cues, localT) {
  bg(ctx, W, H, S, localT + i * 1.9, i * 2.1 + 0.7);
  if (S.letterbox) letterbox(ctx, W, H);
  ring(ctx, W, H, L, S, localT, i);
  brand(ctx, W, H, L, S, '');
  sceneIndex(ctx, W, H, L, S, i, n);
  headline(ctx, W, H, L, S, scene.on_screen || '', p);
  const cue = cues.find(c => localT >= c.start && localT < c.end) || null;
  subtitle(ctx, W, H, L, S, cue ? cue.text : '');
}

function drawOutro(ctx, W, H, L, S, p, project) {
  bg(ctx, W, H, S, p * 2.2 + 9, 3.4);
  if (S.letterbox) letterbox(ctx, W, H);
  brand(ctx, W, H, L, S, project.title);
  const size = Math.round(L.headSize * .92);
  ctx.save();
  ctx.font = `900 ${size}px Cairo, sans-serif`;
  ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  const lines = wrap(ctx, project.cta || project.title, W - L.pad * 2, 2);
  const lineH = size * 1.16;
  const startY = H * .52 - (lines.length - 1) * lineH * .5;
  const rev = easeOut(clamp((p - .06) / .34));
  lines.forEach((ln, i) => {
    const w = ctx.measureText(ln).width;
    const y = startY + i * lineH;
    ctx.save();
    ctx.beginPath(); ctx.rect(W - L.pad - w * rev, y - size * 1.1, w * rev, size * 1.5); ctx.clip();
    ctx.fillStyle = S.text;
    ctx.fillText(ln, W - L.pad, y);
    ctx.restore();
  });
  ctx.fillStyle = S.accent;
  const rw = Math.min(W - L.pad * 2, size * 4) * easeInOut(clamp((p - .3) / .4));
  ctx.fillRect(W - L.pad - rw, startY + (lines.length - 1) * lineH + size * .55, rw, Math.max(4, size * .05));
  ctx.restore();
}

// Main entry: draw the whole video at absolute time t (seconds).
export function drawFrame(ctx, W, H, project, tl, t) {
  const S = STYLES[project.style] || STYLES.cinematic;
  const L = layout(W, H);
  ctx.save();
  ctx.fillStyle = S.bg1; ctx.fillRect(0, 0, W, H);
  if (t < tl.intro.end) {
    const p = (t - tl.intro.start) / (tl.intro.end - tl.intro.start);
    drawIntro(ctx, W, H, L, S, clamp(p), project);
  } else if (t < tl.outro.start) {
    const s = tl.scenes.find(x => t >= x.start && t < x.end) || tl.scenes[tl.scenes.length - 1];
    const localT = t - s.start;
    const p = clamp(localT / Math.max(.2, s.dur));
    drawScene(ctx, W, H, L, S, p, s.scene, s.index, tl.scenes.length, s.cues, localT);
    // scene transition veil
    const inP = clamp(localT / .45);
    if (inP < 1) {
      ctx.fillStyle = `rgba(0,0,0,${(1 - easeOut(inP)) * .55})`;
      ctx.fillRect(0, 0, W, H);
    }
  } else {
    const p = (t - tl.outro.start) / Math.max(.2, tl.outro.end - tl.outro.start);
    drawOutro(ctx, W, H, L, S, clamp(p), project);
  }
  progress(ctx, W, H, L, S, t / Math.max(.1, tl.total));
  ctx.restore();
}

// Build the timeline. sceneDur(i) lets the caller use real audio durations.
export function buildTimeline(project, sceneDur) {
  const introDur = project.hook ? 2.9 : 2.3;
  const outroDur = 3.1;
  let t = introDur;
  const scenes = project.scenes.map((scene, i) => {
    const dur = Math.max(1.6, sceneDur ? sceneDur(i) : (scene.sec || 5));
    const cues = subtitleCues(scene.narration, dur, project.lang);
    const s = { index: i, scene, start: t, dur, end: t + dur, cues };
    t += dur;
    return s;
  });
  const outro = { start: t, end: t + outroDur };
  return { intro: { start: 0, end: introDur }, scenes, outro, total: t + outroDur };
}

// Draw one storyboard thumbnail at a fixed point in the scene.
export function drawThumb(canvas, project, scene, index, n, w = 320, h = 180) {
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const S = STYLES[project.style] || STYLES.cinematic;
  const L = layout(w, h);
  bg(ctx, w, h, S, index * 1.4, index + 1);
  if (S.letterbox) letterbox(ctx, w, h);
  sceneIndex(ctx, w, h, L, S, index, n);
  headline(ctx, w, h, L, S, scene.on_screen || '', .75, 'right');
}
