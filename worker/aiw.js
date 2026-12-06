// Worker AI provider integration with a free-model fallback chain.
// Order: Groq gpt-oss-120b -> Groq gpt-oss-20b -> OpenRouter free model (if key) -> the legacy provider (AI_API_KEY / admin settings).
// Same contract as lib/ai.js: returns null when no provider is configured so callers label results honestly.
import { getSetting } from './authw.js';

export async function aiConfig(db, env) {
  const providers = [];
  const groq = env.GROQ_API_KEY || (await getSetting(db, 'groq_api_key', ''));
  if (groq) {
    const base = 'https://api.groq.com/openai/v1';
    providers.push({ name: 'groq-120b', key: groq, baseUrl: base, model: 'openai/gpt-oss-120b', reasoning: 'low' });
    providers.push({ name: 'groq-20b', key: groq, baseUrl: base, model: 'openai/gpt-oss-20b', reasoning: 'low' });
  }
  const orKey = env.OPENROUTER_API_KEY || (await getSetting(db, 'openrouter_api_key', ''));
  if (orKey) providers.push({ name: 'openrouter', key: orKey, baseUrl: 'https://openrouter.ai/api/v1', model: env.OPENROUTER_MODEL || 'openai/gpt-oss-120b:free' });
  const legacyKey = env.AI_API_KEY || (await getSetting(db, 'ai_api_key', ''));
  if (legacyKey) {
    providers.push({
      name: 'legacy', key: legacyKey,
      baseUrl: env.AI_BASE_URL || (await getSetting(db, 'ai_base_url', 'https://api.openai.com/v1')),
      model: env.AI_MODEL || (await getSetting(db, 'ai_model', 'gpt-4o-mini')),
    });
  }
  return { providers, key: providers.length ? providers[0].key : '' };
}

export async function aiEnabled(db, env) {
  const c = await aiConfig(db, env);
  return c.providers.length > 0;
}

const PLAIN_RULE = {
  ar: '\n\nقواعد التنسيق: نص عادي فقط. لا تستخدم جداول ولا علامات # ولا نجوم ** للتنسيق. استخدم فقرات قصيرة وسطورًا تبدأ بـ "- ". كن مختصرًا (أقل من 400 كلمة) إلا لو طُلب مستند طويل.',
  en: '\n\nFormatting rules: plain text only. No tables, no # headings, no ** bold markers. Use short paragraphs and lines starting with "- ". Be concise (under 400 words) unless a long document is requested.',
};

function withPlain(messages) {
  const out = messages.map((m) => ({ ...m }));
  const i = out.findIndex((m) => m.role === 'system');
  if (i >= 0) {
    const ar = /[\u0600-\u06FF]/.test(out[i].content);
    out[i].content += ar ? PLAIN_RULE.ar : PLAIN_RULE.en;
  }
  return out;
}

async function callProvider(p, messages, maxTokens, timeoutMs = 45000) {
  const body = { model: p.model, messages, max_tokens: Math.max(maxTokens * 4, 4096), temperature: 0.7 };
  if (p.reasoning) body.reasoning_effort = p.reasoning;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(`${p.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST', signal: ctl.signal,
      headers: { 'Authorization': `Bearer ${p.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`${p.name} ${res.status}: ${text.slice(0, 160)}`);
    }
    const data = await res.json();
    let content = data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : null;
    if (content) content = content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    if (!content) throw new Error(`${p.name} empty reply`);
    return content;
  } finally { clearTimeout(timer); }
}

// Cheap provider reachability probe: one tiny completion on the first two providers.
// Returns {ok, model, error} and never throws, so callers can tell the user up front.
export async function health(db, env, { timeoutMs = 8000 } = {}) {
  let cfg;
  try { cfg = await aiConfig(db, env); } catch (e) { return { ok: false, model: '', error: 'config_error' }; }
  const list = (cfg && cfg.providers) || [];
  if (!list.length) return { ok: false, model: '', error: 'not_configured' };
  const errors = [];
  for (const p of list.slice(0, 2)) {
    const t0 = Date.now();
    try {
      const out = await callProvider(p, [{ role: 'user', content: 'ping' }], 4, timeoutMs);
      if (out) return { ok: true, model: p.name, ms: Date.now() - t0 };
    } catch (e) { errors.push(e.message); }
  }
  return { ok: false, model: '', error: errors.join(' | ').slice(0, 180) };
}

export async function chat(cfg, messages, { maxTokens = 2000, plain = true } = {}) {
  if (plain) messages = withPlain(messages);
  const list = cfg && cfg.providers ? cfg.providers : [];
  if (!list.length) return null;
  const errors = [];
  for (const p of list) {
    try { const out = await callProvider(p, messages, maxTokens); return plain ? out.replace(/\*\*/g, '').replace(/^#{1,6}\s*/gm, '').replace(/^\s*---+\s*$/gm, '') : out; }
    catch (e) { errors.push(e.message); }
  }
  throw new Error('AI provider error: ' + errors.join(' | ').slice(0, 300));
}
