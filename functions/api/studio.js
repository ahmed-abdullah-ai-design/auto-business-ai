// EDARA Presentation Studio API: real AI for deck outline + slide rewrite.
// Reuses the project's provider chain (worker/aiw.js). If no provider is configured
// it answers honestly with ai_not_configured instead of faking content.
import { aiConfig, chat } from '../../worker/aiw.js';
import { makeDb } from '../../worker/dbw.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

const LAYOUTS = ['cover', 'section', 'bullets', 'two-col', 'stats', 'quote', 'table', 'chart', 'image', 'closing'];

const SCHEMA_AR = `{
  "title": "عنوان العرض",
  "slides": [
    {"layout": "cover", "kicker": "نص صغير أعلى العنوان", "title": "عنوان الغلاف", "subtitle": "سطر توضيحي", "meta": "اسمك أو جهتك"},
    {"layout": "section", "title": "عنوان القسم", "subtitle": "سطر"},
    {"layout": "bullets", "title": "عنوان الشريحة", "bullets": ["نقطة قصيرة", "نقطة"], "notes": "ملاحظات المتحدث"},
    {"layout": "two-col", "title": "عنوان", "bullets": ["نقطة", "نقطة"], "callout": "جملة جانبية"},
    {"layout": "stats", "title": "أرقام", "stats": [{"value": "٪", "label": "وصف"}]},
    {"layout": "quote", "title": "جملة اقتباس", "subtitle": "المصدر"},
    {"layout": "table", "title": "جدول", "table": {"head": ["عمود ١", "عمود ٢"], "rows": [["قيمة", "قيمة"]]}},
    {"layout": "chart", "title": "رسم بياني", "chart": {"kind": "bar", "labels": ["أ", "ب"], "values": [1, 2]}},
    {"layout": "closing", "title": "شكرًا", "subtitle": "أسئلة؟", "meta": "وسيلة تواصل"}
  ]
}`;

function promptDeck(o) {
  const ar = o.lang !== 'en';
  const rules = ar
    ? `قواعد صارمة:
- أعد JSON فقط بدون أي شرح وبدون علامات \`\`\` وبدون نص قبل أو بعد.
- كل شريحة لها layout من هذه القائمة فقط: ${LAYOUTS.join(', ')}.
- أول شريحة cover وآخر شريحة closing.
- أقصى ٦ نقاط في الشريحة، وكل نقطة جملة واحدة قصيرة (أقل من ١٢٠ حرفًا).
- لا تختلق أرقامًا أو إحصاءات أو شهادات أو مصادر. لو محتاج رقم والمستخدم لم يقدمه، استخدم صياغة نوعية بدون رقم.
- في شرائح stats استخدم أرقامًا قدمها المستخدم فقط، وإلا فاستخدم رموزًا مثل "—" مع وصف.
- اكتب notes لكل شريحة محتوى: نقطة أو جملتان للمتحدث.
- لا تنسب أي عبارة لشخص أو جهة. لو استخدمت شريحة quote فلتكن جملة مبدأ من صلب المحتوى، وبدون subtitle ينسبها لخبير أو مصدر.
- المحتوى عربي فصيح واضح، بلا حشو.`
    : `Strict rules:
- Return JSON only, no prose, no \`\`\` fences.
- Every slide uses one layout from: ${LAYOUTS.join(', ')}.
- First slide is cover, last is closing.
- Max 6 bullets per slide, each one short sentence (under 120 chars).
- Never invent statistics, quotes, sources or testimonials. If a number is needed and the user gave none, use qualitative wording.
- In stats slides use only numbers the user supplied, otherwise use "—" with a label.
- Write speaker notes for every slide.
- Clear, plain English, no filler.`;
  const user = ar
    ? `الموضوع أو النص:\n"""${o.topic}"""\n\nالجمهور: ${o.audience || 'عام'}\nعدد الشرائح المطلوب: ${o.count}\n\nأعد JSON بهذا الشكل:\n${SCHEMA_AR}`
    : `Topic or source text:\n"""${o.topic}"""\n\nAudience: ${o.audience || 'general'}\nSlide count: ${o.count}\n\nReturn JSON in this shape:\n${SCHEMA_AR}`;
  return [
    { role: 'system', content: (ar ? 'أنت مدير إبداعي وكاتب عروض تقديمية محترف. مهمتك بناء هيكل عرض واضح ومنطقي.' : 'You are a senior presentation writer and creative director.') + '\n' + rules },
    { role: 'user', content: user },
  ];
}

function promptSlide(o) {
  const ar = o.lang !== 'en';
  const s = o.slide || {};
  const rules = ar
    ? `أعد JSON فقط لشريحة واحدة بنفس الـ layout "${s.layout}" وبنفس الحقول. حسّن الصياغة والاختصار، ولا تختلق أرقامًا. أقصى ٦ نقاط.`
    : `Return JSON for a single slide, same layout "${s.layout}" and same fields. Tighten the wording, invent no numbers, max 6 bullets.`;
  return [
    { role: 'system', content: (ar ? 'أنت محرر عروض تقديمية دقيق.' : 'You are a precise presentation editor.') + '\n' + rules },
    { role: 'user', content: JSON.stringify({ deck: o.topic, slide: s }) },
  ];
}

function extractJson(text) {
  if (!text) return null;
  let t = String(text).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a === -1 || b === -1 || b <= a) return null;
  t = t.slice(a, b + 1);
  try { return JSON.parse(t); } catch (e) {}
  // tolerate trailing commas
  try { return JSON.parse(t.replace(/,\s*([}\]])/g, '$1')); } catch (e) { return null; }
}

function sanitizeDeck(d, lang, topic) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.slides)) return null;
  const out = { title: String(d.title || (lang === 'ar' ? 'عرض' : 'Deck')).slice(0, 160), lang: lang, slides: [] };
  d.slides.slice(0, 14).forEach(function (s, i) {
    if (!s || typeof s !== 'object') return;
    const layout = LAYOUTS.indexOf(s.layout) !== -1 ? s.layout : (i === 0 ? 'cover' : 'bullets');
    const o = { layout: layout };
    ['kicker', 'title', 'subtitle', 'meta', 'callout', 'notes'].forEach(function (k) {
      if (s[k]) o[k] = String(s[k]).slice(0, 400);
    });
    if (Array.isArray(s.bullets)) o.bullets = s.bullets.slice(0, 6).map(function (b) { return String(b).slice(0, 220); });
    if (Array.isArray(s.stats)) o.stats = s.stats.slice(0, 3).map(function (x) { return { value: String((x && x.value) || '').slice(0, 24), label: String((x && x.label) || '').slice(0, 120) }; });
    if (s.table && Array.isArray(s.table.head)) o.table = { head: s.table.head.slice(0, 6).map(String), rows: (s.table.rows || []).slice(0, 8).map(function (r) { return (r || []).slice(0, 6).map(String); }) };
    if (s.chart && Array.isArray(s.chart.values)) o.chart = { kind: ['bar', 'line', 'pie', 'doughnut'].indexOf(s.chart.kind) !== -1 ? s.chart.kind : 'bar', labels: (s.chart.labels || []).map(String).slice(0, 12), values: s.chart.values.map(Number).slice(0, 12), title: String(s.chart.title || '').slice(0, 120) };
    // no invented attribution: a quote slide keeps its subtitle only if the user's text had it
    if (o.layout === 'quote' && o.subtitle && topic && String(topic).indexOf(o.subtitle) === -1) delete o.subtitle;
    // drop obvious placeholders the model leaves behind
    if (o.meta && /(اسمك|جهتك|اسم الشركة|your name|company name|your company)/i.test(o.meta)) delete o.meta;
    // a bare 'اسم المدرب / اسم المتحدث / اسم الجهة' is a placeholder, not a credit
    if (o.meta && /^\s*(اسم|الاسم)\s*(المدرب|المتحدث|المؤلف|الجهة|الشركة|الفريق)?\s*$/i.test(o.meta)) delete o.meta;
    // never ship an invented contact: meta on cover/closing only if the user's text had it
    if (o.meta && topic && String(topic).indexOf(o.meta) === -1 && /(@|www\.|https?:|\+?\d{6,})/.test(o.meta)) delete o.meta;
    // a stats slide whose values are all placeholders reads as broken: turn it into bullets
    if (o.layout === 'stats') {
      const vals = (o.stats || []).map(function (x) { return String(x.value || '').trim(); });
      const real = vals.filter(function (v) { return v && !/^[\u2014\u2013\-\u2015\u2212\s]*$/.test(v) && !/^(n\/?a|—|-)$/i.test(v); });
      if (!real.length && (o.stats || []).length) {
        o.layout = 'bullets';
        o.bullets = o.stats.map(function (x) { return String(x.label || '').trim(); }).filter(Boolean).slice(0, 6);
        delete o.stats;
      }
    }
    out.slides.push(o);
  });
  if (!out.slides.length) return null;
  return out;
}

export async function onRequestPost(context) {
  const { request, env } = context;
  let body = {};
  try { body = await request.json(); } catch (e) { return json({ ok: false, error: 'bad_json' }, 400); }
  const action = String(body.action || '');

  let db = null;
  try { db = env.DB ? makeDb(env.DB) : null; } catch (e) { db = null; }

  let cfg = null;
  try { cfg = await aiConfig(db, env); } catch (e) { cfg = null; }
  const provider = cfg && cfg.providers && cfg.providers.length ? cfg.providers[0].name : '';

  if (action === 'health') {
    return json({ ok: true, ai: !!provider, model: provider || '' });
  }
  if (!provider) return json({ ok: false, error: 'ai_not_configured' }, 503);

  if (action === 'deck') {
    const topic = String(body.topic || '').trim();
    if (topic.length < 8) return json({ ok: false, error: 'topic_too_short' }, 400);
    if (topic.length > 6000) return json({ ok: false, error: 'topic_too_long' }, 400);
    const lang = body.lang === 'en' ? 'en' : 'ar';
    const count = Math.max(4, Math.min(12, Number(body.count) || 8));
    try {
      const text = await chat(cfg, promptDeck({ topic, audience: String(body.audience || '').slice(0, 300), count, lang }), { maxTokens: 3000, plain: false });
      const parsed = extractJson(text);
      const deck = sanitizeDeck(parsed, lang, topic);
      if (!deck) return json({ ok: false, error: 'ai_bad_output' }, 502);
      return json({ ok: true, model: provider, deck: deck });
    } catch (e) {
      return json({ ok: false, error: 'ai_failed', detail: String(e.message || e).slice(0, 240) }, 502);
    }
  }

  if (action === 'slide') {
    const lang = body.lang === 'en' ? 'en' : 'ar';
    const slide = body.slide && typeof body.slide === 'object' ? body.slide : null;
    if (!slide) return json({ ok: false, error: 'no_slide' }, 400);
    try {
      const text = await chat(cfg, promptSlide({ slide, lang, topic: String(body.topic || '').slice(0, 200) }), { maxTokens: 900, plain: false });
      const parsed = extractJson(text);
      if (!parsed) return json({ ok: false, error: 'ai_bad_output' }, 502);
      return json({ ok: true, model: provider, slide: parsed });
    } catch (e) {
      return json({ ok: false, error: 'ai_failed', detail: String(e.message || e).slice(0, 240) }, 502);
    }
  }

  return json({ ok: false, error: 'unknown_action' }, 400);
}

export async function onRequestGet() {
  return json({ ok: true, service: 'edara-presentation-studio', method: 'POST' });
}
