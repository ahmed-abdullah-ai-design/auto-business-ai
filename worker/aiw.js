// Worker AI provider integration (async config from env vars, falling back to admin settings).
// Same contract as lib/ai.js: returns null when no key is configured so callers label results honestly.
import { getSetting } from './authw.js';

export async function aiConfig(db, env) {
  return {
    key: env.AI_API_KEY || (await getSetting(db, 'ai_api_key', '')),
    baseUrl: env.AI_BASE_URL || (await getSetting(db, 'ai_base_url', 'https://api.openai.com/v1')),
    model: env.AI_MODEL || (await getSetting(db, 'ai_model', 'gpt-4o-mini')),
  };
}

export async function aiEnabled(db, env) {
  return Boolean(env.AI_API_KEY || (await getSetting(db, 'ai_api_key', '')));
}

export async function chat(cfg, messages, { maxTokens = 2000 } = {}) {
  if (!cfg.key) return null;
  const res = await fetch(`${cfg.baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${cfg.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: cfg.model, messages, max_tokens: Math.max(maxTokens * 4, 4096), temperature: 0.7 }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`AI provider error ${res.status}: ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : null;
}
