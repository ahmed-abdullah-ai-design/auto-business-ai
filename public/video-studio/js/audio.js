// Audio: decode real TTS output, build a deterministic mix, and play it back.
let ctx = null;
export function audioCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}
export async function decodeBlob(blob) {
  const buf = await blob.arrayBuffer();
  return await audioCtx().decodeAudioData(buf.slice(0));
}

// Place each scene's narration at its scene start, with a small lead-in.
export async function buildMix(tl, buffers, sampleRate = 48000) {
  const dur = Math.max(1, tl.total);
  const off = new OfflineAudioContext(2, Math.ceil(dur * sampleRate), sampleRate);
  tl.scenes.forEach((s) => {
    const b = buffers[s.index];
    if (!b) return;
    const src = off.createBufferSource();
    src.buffer = b;
    const start = s.start + 0.30;
    src.connect(off.destination);
    src.start(start);
  });
  return await off.startRendering();
}

export function playFrom(tl, buffers, fromT, onTick, onEnd) {
  const ac = audioCtx();
  if (ac.state === 'suspended') ac.resume();
  const nodes = [];
  const t0 = ac.currentTime + 0.08;
  const master = ac.createGain();
  master.gain.value = 1;
  master.connect(ac.destination);
  tl.scenes.forEach((s) => {
    const b = buffers[s.index];
    if (!b) return;
    const startAt = s.start + 0.30;
    const endAt = startAt + b.duration;
    if (endAt <= fromT) return;
    const src = ac.createBufferSource();
    src.buffer = b;
    src.connect(master);
    const when = t0 + Math.max(0, startAt - fromT);
    const offset = Math.max(0, fromT - startAt);
    src.start(when, offset);
    nodes.push(src);
  });
  let raf = 0;
  const startedAt = performance.now();
  const tick = () => {
    const t = fromT + (performance.now() - startedAt) / 1000;
    onTick && onTick(t);
    if (t >= tl.total) { onEnd && onEnd(); return; }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return {
    stop() {
      cancelAnimationFrame(raf);
      nodes.forEach(n => { try { n.stop(); } catch (e) {} });
      try { master.disconnect(); } catch (e) {}
    }
  };
}

// Join several decoded TTS pieces into one buffer with a small gap between them.
export function concatBuffers(buffers, gap = 0.12) {
  const list = buffers.filter(Boolean);
  if (!list.length) return null;
  const sr = list[0].sampleRate;
  const gapFrames = Math.round(gap * sr);
  const total = list.reduce((n, b) => n + b.length, 0) + gapFrames * (list.length - 1);
  const out = audioCtx().createBuffer(1, total, sr);
  const ch = out.getChannelData(0);
  let o = 0;
  list.forEach((b, i) => {
    const src = b.getChannelData(0);
    for (let k = 0; k < src.length; k++) ch[o + k] = src[k];
    o += src.length;
    if (i < list.length - 1) o += gapFrames;
  });
  return out;
}

export function audioBufferToWav(b) {
  const ch = b.numberOfChannels, len = b.length, sr = b.sampleRate;
  const data = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) data.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); data.setUint32(4, 36 + len * ch * 2, true); ws(8, 'WAVE');
  ws(12, 'fmt '); data.setUint32(16, 16, true); data.setUint16(20, 1, true);
  data.setUint16(22, ch, true); data.setUint32(24, sr, true);
  data.setUint32(28, sr * ch * 2, true); data.setUint16(32, ch * 2, true); data.setUint16(34, 16, true);
  ws(36, 'data'); data.setUint32(40, len * ch * 2, true);
  const chans = []; for (let c = 0; c < ch; c++) chans.push(b.getChannelData(c));
  let o = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
    const v = Math.max(-1, Math.min(1, chans[c][i]));
    data.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2;
  }
  return new Blob([data.buffer], { type: 'audio/wav' });
}
