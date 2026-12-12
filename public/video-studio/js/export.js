// Export: real encoded video file from the same renderer.
// Primary: WebCodecs frame-accurate encode + WebM/MP4 muxing.
// Fallback: MediaRecorder realtime capture.
import { drawFrame } from './render.js';

const FPS = 30;

async function pickVideoCodec(W, H, needAudio) {
  const cands = [
    { name: 'mp4', container: 'mp4', vcodec: 'avc1.4d0034', acodec: 'mp4a.40.2', ext: 'mp4', mime: 'video/mp4' },
    { name: 'mp4-opus', container: 'mp4', vcodec: 'avc1.4d0034', acodec: 'opus', ext: 'mp4', mime: 'video/mp4' },
    { name: 'webm', container: 'webm', vcodec: 'vp09.00.10.08', acodec: 'opus', ext: 'webm', mime: 'video/webm' },
    { name: 'webm-vp8', container: 'webm', vcodec: 'vp8', acodec: 'opus', ext: 'webm', mime: 'video/webm' },
  ];
  if (typeof VideoEncoder === 'undefined') return null;
  for (const c of cands) {
    try {
      const v = await VideoEncoder.isConfigSupported({ codec: c.vcodec, width: W, height: H, bitrate: 12_000_000, framerate: FPS });
      if (!v.supported) continue;
      if (needAudio && typeof AudioEncoder !== 'undefined') {
        const a = await AudioEncoder.isConfigSupported({ codec: c.acodec, sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 });
        if (!a.supported) continue;
      }
      return c;
    } catch (e) { /* try next */ }
  }
  return null;
}

function bitrateFor(W, H, quality) {
  const px = W * H;
  const base = quality === '720' ? 6e6 : 12e6;
  return Math.round(base * (px / (1920 * 1080)) + base * 0.35);
}

async function encodeAudioTrack(AudioEncoderCls, mix, muxer, codec) {
  const enc = new AudioEncoderCls({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (e) => { throw e; },
  });
  enc.configure({ codec, sampleRate: mix.sampleRate, numberOfChannels: 2, bitrate: 128000 });
  const CH = 2, total = mix.length, step = 4096;
  const L = mix.getChannelData(0), R = mix.getChannelData(1);
  for (let i = 0; i < total; i += step) {
    const n = Math.min(step, total - i);
    const data = new Float32Array(n * CH);
    data.set(L.subarray(i, i + n), 0);
    data.set(R.subarray(i, i + n), n);
    const ad = new AudioData({
      format: 'f32-planar', sampleRate: mix.sampleRate, numberOfFrames: n,
      numberOfChannels: CH, timestamp: Math.round((i / mix.sampleRate) * 1e6), data,
    });
    enc.encode(ad);
    ad.close();
    if (enc.encodeQueueSize > 8) await new Promise(r => setTimeout(r, 0));
  }
  await enc.flush();
}

export async function exportVideo({ canvas, W, H, project, tl, mix, quality, onProgress }) {
  const total = tl.total;
  const frames = Math.max(1, Math.ceil(total * FPS));
  const codec = await pickVideoCodec(W, H, !!mix);

  if (!codec) return await exportWithMediaRecorder({ canvas, W, H, project, tl, mix, onProgress });

  const mod = codec.container === 'mp4'
    ? await import('../vendor/mp4-muxer.mjs')
    : await import('../vendor/webm-muxer.mjs');

  const target = new mod.ArrayBufferTarget();
  const cfg = { target, fastStart: 'in-memory' };
  const withAudio = !!mix;
  if (codec.container === 'mp4') {
    cfg.video = { codec: 'avc', width: W, height: H };
    if (withAudio) cfg.audio = { codec: codec.acodec === 'opus' ? 'opus' : 'aac', sampleRate: 48000, numberOfChannels: 2 };
  } else {
    cfg.video = { codec: codec.vcodec === 'vp8' ? 'V_VP8' : 'V_VP9', width: W, height: H, frameRate: FPS };
    if (withAudio) cfg.audio = { codec: 'A_OPUS', sampleRate: 48000, numberOfChannels: 2 };
  }
  const muxer = new mod.Muxer(cfg);

  if (withAudio && typeof AudioEncoder !== 'undefined') {
    await encodeAudioTrack(AudioEncoder, mix, muxer, codec.acodec);
  }

  const venc = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => { throw e; },
  });
  venc.configure({ codec: codec.vcodec, width: W, height: H, bitrate: bitrateFor(W, H, quality), framerate: FPS });

  const ctx = canvas.getContext('2d');
  for (let f = 0; f < frames; f++) {
    const t = Math.min(total - 0.0001, f / FPS);
    drawFrame(ctx, W, H, project, tl, t);
    const frame = new VideoFrame(canvas, { timestamp: Math.round((f / FPS) * 1e6), duration: Math.round(1e6 / FPS) });
    venc.encode(frame, { keyFrame: f % (FPS * 2) === 0 });
    frame.close();
    if (venc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 0));
    if (f % 5 === 0) onProgress && onProgress(f / frames, 'ترميز الفيديو ' + Math.round((f / frames) * 100) + '%');
  }
  await venc.flush();
  muxer.finalize();
  const blob = new Blob([target.buffer], { type: codec.mime });
  onProgress && onProgress(1, 'تم');
  return { blob, ext: codec.ext, mime: codec.mime, engine: 'WebCodecs ' + codec.vcodec };
}

async function exportWithMediaRecorder({ canvas, W, H, project, tl, mix, onProgress }) {
  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(FPS);
  let ac = null;
  if (mix) {
    ac = new AudioContext({ sampleRate: 48000 });
    const src = ac.createBufferSource();
    src.buffer = mix;
    const dest = ac.createMediaStreamDestination();
    src.connect(dest);
    dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    src.start();
  }
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm';
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrateFor(W, H, '1080') });
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(res => { rec.onstop = res; });
  rec.start(200);
  const t0 = performance.now();
  await new Promise((resolve) => {
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      if (t >= tl.total) return resolve();
      drawFrame(ctx, W, H, project, tl, Math.min(t, tl.total - 0.001));
      onProgress && onProgress(t / tl.total, 'تسجيل ' + Math.round((t / tl.total) * 100) + '%');
      requestAnimationFrame(loop);
    };
    loop();
  });
  rec.stop();
  await done;
  if (ac) { try { ac.close(); } catch (e) {} }
  const blob = new Blob(chunks, { type: 'video/webm' });
  onProgress && onProgress(1, 'تم');
  return { blob, ext: 'webm', mime: 'video/webm', engine: 'MediaRecorder (fallback)' };
}
