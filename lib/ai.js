// AI provider integration structure.
// If AI_API_KEY is configured (OpenAI-compatible endpoint), real AI calls are made.
// Otherwise the built-in rule-based engine produces structured results locally.
// We never claim AI output when the key is absent; responses carry engine: 'local' | 'ai'.
const { getSetting } = require('./auth');

function aiConfig() {
  return {
    key: process.env.AI_API_KEY || getSetting('ai_api_key', ''),
    baseUrl: process.env.AI_BASE_URL || getSetting('ai_base_url', 'https://api.openai.com/v1'),
    model: process.env.AI_MODEL || getSetting('ai_model', 'gpt-4o-mini'),
  };
}
function aiEnabled() { return Boolean(aiConfig().key); }

async function chat(messages, { maxTokens = 2000 } = {}) {
  const cfg = aiConfig();
  if (!cfg.key) return null; // caller falls back to local engine
  const res = await fetch(`${cfg.baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${cfg.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: cfg.model, messages, max_tokens: maxTokens, temperature: 0.7 }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`AI provider error ${res.status}: ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : null;
}

module.exports = { aiEnabled, aiConfig, chat };
