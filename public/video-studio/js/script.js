// Script + storyboard generation: prompt building and strict JSON parsing.

export function buildScriptPrompt(o) {
  const langName = o.lang === 'en' ? 'English' : 'Arabic (Modern Standard, clear, natural for voice-over)';
  const words = Math.round((o.seconds / 60) * 145); // ~145 wpm narration
  const sys = `You are a professional video director, scriptwriter and storyboard artist working for an Arabic digital education brand.
You plan short-form and long-form video that is publishable, not a summary. You never invent facts, statistics, names, prices or quotes. If a claim would need a source, you leave it out.
You write in ${langName}.

Return ONLY a JSON object, no prose, no markdown fences, with this exact shape:
{
  "title": "video title",
  "hook": "the first 3 seconds, spoken, must earn attention",
  "cta": "closing line that asks the viewer for one clear action",
  "scenes": [
    {
      "narration": "exactly what the voice-over says in this scene",
      "on_screen": "the short on-screen headline for this scene, max 6 words",
      "visual": "precise visual description of the scene, for a director and for a future video engine",
      "shot": "shot type, e.g. wide / medium / close-up / over-the-shoulder / top-down / macro",
      "camera": "camera movement, e.g. slow push-in / pan right / static / handheld follow",
      "lighting": "lighting and mood, e.g. warm key light from the left, deep shadows",
      "sfx": "sound effects or ambience for this scene",
      "music": "music cue for this scene",
      "sec": 5
    }
  ]
}

Hard rules:
- The total spoken narration must be about ${words} words (target ${o.seconds} seconds of speech).
- Scene count: between 4 and 8.
- "sec" is the planned duration of that scene in seconds; the sum must be close to ${o.seconds}.
- Narration is spoken text only: no stage directions, no brackets, no emoji, no numbers written as digits when they are hard to read aloud.
- on_screen is a headline, not a copy of the narration.
- visual must describe something a camera could actually show. No abstract mood words alone.
- Every scene must move the idea forward. No filler, no repetition, no "in this video we will".`;

  const user = `Video idea: ${o.idea}
Content type: ${o.type}
Visual style: ${o.style}
Target length: ${o.seconds} seconds
Aspect ratio: ${o.aspect}
Language: ${langName}

Write the script and the scene breakdown now. JSON only.`;
  return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}

export function buildScenePrompt(o, project, index) {
  const scene = project.scenes[index];
  const others = project.scenes.map((s, i) => `${i + 1}. ${s.narration}`).join('\n');
  const sys = `You rewrite ONE scene of a video script. Keep the video's story continuous with the other scenes and keep the same JSON shape for a single scene object:
{"narration":"...","on_screen":"...","visual":"...","shot":"...","camera":"...","lighting":"...","sfx":"...","music":"...","sec":5}
Return ONLY that JSON object. Language: ${o.lang === 'en' ? 'English' : 'Arabic (Modern Standard)'}. No invented facts.`;
  const user = `Video idea: ${o.idea}
Title: ${project.title}
Scene ${index + 1} currently says: ${scene.narration}
Its on-screen headline: ${scene.on_screen}

All scenes in order:
${others}

Rewrite scene ${index + 1} to be sharper and more visual${o.note ? '. Direction from the editor: ' + o.note : ''}. Keep it about ${scene.sec || 5} seconds of speech. JSON only.`;
  return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}

export function buildStoryboardFixPrompt(o, project) {
  const sys = `You are a continuity editor. Review a video script for errors and contradictions, then return ONLY JSON:
{"issues":["..."],"fixed":{"title":"...","hook":"...","cta":"...","scenes":[{"narration":"...","on_screen":"...","visual":"...","shot":"...","camera":"...","lighting":"...","sfx":"...","music":"...","sec":5}]}}
"issues" lists real problems only (continuity, claims that need a source, repetition, scenes that cannot be filmed). If nothing is wrong, return an empty issues array and echo the script back in "fixed" unchanged.`;
  const user = `Script to review:\n${JSON.stringify({ title: project.title, hook: project.hook, cta: project.cta, scenes: project.scenes.map(s => ({ narration: s.narration, on_screen: s.on_screen, visual: s.visual, shot: s.shot, camera: s.camera, lighting: s.lighting, sfx: s.sfx, music: s.music, sec: s.sec })) }, null, 1)}`;
  return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}

function stripFences(t) {
  let s = String(t || '').trim();
  s = s.replace(/^```(?:json)?/i, '').replace(/```$/,'').trim();
  return s;
}

export function parseJSONLoose(text) {
  const s = stripFences(text);
  try { return JSON.parse(s); } catch (e) {}
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a >= 0 && b > a) {
    const core = s.slice(a, b + 1);
    try { return JSON.parse(core); } catch (e) {}
    // common repairs
    const fixed = core
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/[\u2018\u2019]/g, "'");
    try { return JSON.parse(fixed); } catch (e) {}
  }
  const e = new Error('bad_json');
  e.detail = s.slice(0, 240);
  throw e;
}

const str = (v, d = '') => (typeof v === 'string' ? v.trim() : (v == null ? d : String(v)));
const num = (v, d) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : d; };

export function normalizeScene(raw, i) {
  return {
    id: 's' + (i + 1) + '-' + Math.random().toString(36).slice(2, 7),
    narration: str(raw.narration || raw.voiceover || raw.text),
    on_screen: str(raw.on_screen || raw.onscreen || raw.headline || raw.title),
    visual: str(raw.visual || raw.visual_description || raw.description),
    shot: str(raw.shot || raw.shot_type),
    camera: str(raw.camera || raw.camera_move),
    lighting: str(raw.lighting),
    sfx: str(raw.sfx || raw.sound),
    music: str(raw.music),
    sec: num(raw.sec || raw.duration || raw.seconds, 5),
  };
}

export function normalizeProject(raw, o) {
  const scenes = Array.isArray(raw.scenes) ? raw.scenes.map(normalizeScene) : [];
  if (!scenes.length) { const e = new Error('no_scenes'); throw e; }
  return {
    title: str(raw.title) || (o.idea || '').slice(0, 60),
    hook: str(raw.hook),
    cta: str(raw.cta || raw.closing),
    scenes: scenes.slice(0, 10),
  };
}

// Split narration into subtitle cues of at most ~42 chars, 2 lines each.
export function subtitleCues(text, duration, lang) {
  const maxChars = lang === 'en' ? 46 : 40;
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) { cur = w; continue; }
    if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  // group 2 lines per cue
  const cues = [];
  for (let i = 0; i < lines.length; i += 2) cues.push([lines[i], lines[i + 1]].filter(Boolean).join('\n'));
  const totalChars = cues.reduce((a, c) => a + c.length, 0) || 1;
  let t = 0;
  return cues.map(c => {
    const d = Math.max(0.9, duration * (c.length / totalChars));
    const cue = { start: t, end: Math.min(duration, t + d), text: c };
    t += d;
    return cue;
  });
}

export function toSRT(cues, offset = 0) {
  const ts = (s) => {
    const ms = Math.max(0, Math.round(s * 1000));
    const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
    const m = String(Math.floor(ms / 60000) % 60).padStart(2, '0');
    const sec = String(Math.floor(ms / 1000) % 60).padStart(2, '0');
    const mm = String(ms % 1000).padStart(3, '0');
    return `${h}:${m}:${sec},${mm}`;
  };
  return cues.map((c, i) => `${i + 1}\n${ts(c.start + offset)} --> ${ts(c.end + offset)}\n${c.text}`).join('\n\n') + '\n';
}
