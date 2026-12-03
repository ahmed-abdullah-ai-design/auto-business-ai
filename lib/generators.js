// Generation runner: local engine + optional AI enrichment.
const reg = require('./registry');
const ai = require('./ai');

// Run a generator; if an AI key exists, enrich the local result with an AI-written section.
async function runGenerator(entry, input, lang) {
  const result = entry.fn(input || {}, lang);
  result.engine = 'local';
  if (await Promise.resolve(ai.aiEnabled())) {
    try {
      const sys = lang === 'ar' ? 'أنت مستشار أعمال محترف. أجب بالعربية بشكل عملي ومختصر.' : 'You are a professional business consultant. Answer in English, practical and concise.';
      const userMsg = `${entry.name_en}\nInputs: ${JSON.stringify(input || {})}\nLocal structured result: ${JSON.stringify(result.sections.map(s => s.heading))}`;
      const content = await ai.chat([{ role: 'system', content: sys }, { role: 'user', content: userMsg }], { maxTokens: 1500 });
      if (content) {
        result.sections.push({ heading: lang === 'ar' ? 'تحليل إضافي بالذكاء الاصطناعي' : 'AI deep-dive', text: content });
        result.engine = 'ai';
      }
    } catch (e) {
      result.ai_error = String(e.message || e).slice(0, 200);
    }
  }
  result.generated_at = new Date().toISOString();
  return result;
}

module.exports = { ...reg, runGenerator };
