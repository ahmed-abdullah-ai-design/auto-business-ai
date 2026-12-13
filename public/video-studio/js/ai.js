// Studio engine client. All calls go through this platform's own API, so the
// provider key stays on the server and never reaches the browser.
const API = '/api/studio';

async function post(path, body) {
  const r = await fetch(API + path, {
    method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  if (r.status === 401) { const e = new Error('auth_required'); e.code = 'auth_required'; throw e; }
  if (!r.ok) {
    let d = '';
    try { d = await r.text(); } catch (e) {}
    const e = new Error('api_failed');
    e.detail = 'HTTP ' + r.status + ' ' + d.slice(0, 240);
    throw e;
  }
  return r;
}

export async function health() {
  try {
    const r = await post('/health', {});
    const d = await r.json();
    return { ok: !!d.ok, models: d.models || [], narration: d.narration || (d.tts ? 'ready' : 'unavailable'), error: d.error || '' };
  } catch (e) {
    return { ok: false, error: e.code || e.detail || String(e.message || e), models: [], narration: 'unavailable' };
  }
}

export async function chat(messages, opts = {}) {
  const r = await post('/script', {
    messages,
    json: !!opts.json,
    temperature: opts.temperature ?? 0.7,
    max_tokens: opts.maxTokens || 3000,
  });
  const d = await r.json();
  if (!d.ok) { const e = new Error('llm_failed'); e.detail = d.error || 'empty'; throw e; }
  const out = String(d.text || '').trim();
  if (!out) { const e = new Error('llm_empty'); throw e; }
  return out;
}

// The provider caps one request at 200 characters, so narration is split.
export function splitForTTS(text, max = 90) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= max) return [clean];
  const parts = [];
  let rest = clean;
  while (rest.length > max) {
    let cut = -1;
    const win = rest.slice(0, max);
    for (const sep of ['. ', '؟ ', '! ', ': ', '، ', '; ', ', ', ' ']) {
      const i = win.lastIndexOf(sep);
      if (i > max * 0.45) { cut = i + sep.length; break; }
    }
    if (cut < 0) cut = max;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

// Narration is PAUSED (2026-12-13): the engine it used is not a supported service and the rights
// to its output are not verified. The studio must not call the voice endpoint, and must never fall
// back to a different engine. Script, storyboard, subtitles, render and export keep working.
export const NARRATION_PAUSED = true;

function narrationPaused() {
  const e = new Error('narration_paused');
  e.code = 'narration_paused';
  e.detail = 'narration_paused';
  return e;
}

export async function speak(text, { voice, model } = {}) {
  if (NARRATION_PAUSED) throw narrationPaused();
  const r = await post('/voice', { text: String(text).slice(0, 200), voice, model });
  return await r.blob();
}

export async function speakAll(text, opts = {}, onPart) {
  if (NARRATION_PAUSED) throw narrationPaused();
  const parts = splitForTTS(text);
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    out.push(await speak(parts[i], opts));
    if (onPart) onPart(i + 1, parts.length);
  }
  return out;
}
