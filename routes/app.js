// Core app routes: catalog, generation, projects, tasks, notifications, support
const express = require('express');
const db = require('../db');
const { requireAuth, activePlan, creditBalance, addCredits, audit, rateLimit, getSetting } = require('../lib/auth');
const gen = require('../lib/generators');
const router = express.Router();

router.get('/catalog', (req, res) => {
  res.json({
    tools: gen.TOOLS.map(t => ({ code: t.code, name_ar: t.name_ar, name_en: t.name_en, inputs: t.inputs })),
    modes: gen.MODES.map(m => ({ code: m.code, name_ar: m.name_ar, name_en: m.name_en, inputs: m.inputs })),
  });
});

function usageToday(userId) {
  return db.prepare(`SELECT COUNT(*) c FROM ai_usage WHERE user_id=? AND date(created_at)=date('now')`).get(userId).c;
}

async function handleGenerate(req, res, entry, kind) {
  const plan = activePlan(req.user.id);
  const lang = (req.body && req.body.lang) || req.user.preferred_lang || 'ar';
  // limits: -1 = unlimited
  const limit = kind === 'mode' ? plan.generations_limit : plan.tools_limit;
  if (limit >= 0 && usageToday(req.user.id) >= limit) {
    return res.status(402).json({ error: 'limit_reached', plan: plan.code, limit });
  }
  if (creditBalance(req.user.id) <= 0) return res.status(402).json({ error: 'no_credits' });
  for (const f of entry.inputs) {
    if (f.required && !(req.body.input || {})[f.key]) return res.status(400).json({ error: 'missing_field', field: f.key });
  }
  const result = await gen.runGenerator(entry, req.body.input || {}, lang === 'en' ? 'en' : 'ar');
  addCredits(req.user.id, -1, `${kind}:${entry.code}`);
  db.prepare('INSERT INTO ai_usage (user_id, action, tool, credits_used) VALUES (?,?,?,1)').run(req.user.id, kind, entry.code);
  res.json({ ok: true, result, remaining_credits: creditBalance(req.user.id) });
}

router.post('/generate/tool/:code', requireAuth, rateLimit({ windowMs: 60000, max: 30, keyFn: r => String(r.user.id) }), async (req, res) => {
  const entry = gen.toolByCode[req.params.code];
  if (!entry) return res.status(404).json({ error: 'unknown_tool' });
  try { await handleGenerate(req, res, entry, 'tool'); } catch (e) { res.status(500).json({ error: 'generation_failed', detail: String(e.message || e).slice(0, 200) }); }
});
router.post('/generate/mode/:code', requireAuth, rateLimit({ windowMs: 60000, max: 30, keyFn: r => String(r.user.id) }), async (req, res) => {
  const entry = gen.modeByCode[req.params.code];
  if (!entry) return res.status(404).json({ error: 'unknown_mode' });
  try { await handleGenerate(req, res, entry, 'mode'); } catch (e) { res.status(500).json({ error: 'generation_failed', detail: String(e.message || e).slice(0, 200) }); }
});

// Document center (P6): proposals / quotations / contracts from the user's own inputs
const docgen = require('../lib/docgen');
const ai = require('../lib/ai');

const DOC_KINDS = ['proposal', 'quotation', 'contract'];

router.get('/documents', requireAuth, (req, res) => {
  res.json({ items: db.prepare('SELECT id, kind, title, engine, created_at, updated_at FROM documents WHERE user_id=? ORDER BY updated_at DESC LIMIT 100').all(req.user.id) });
});
router.post('/documents/generate', requireAuth, rateLimit({ windowMs: 60000, max: 20, keyFn: r => String(r.user.id) }), async (req, res) => {
  const b = req.body || {};
  const kind = DOC_KINDS.includes(b.kind) ? b.kind : null;
  if (!kind) return res.status(400).json({ error: 'bad_kind' });
  const plan = activePlan(req.user.id);
  if (plan.tools_limit >= 0 && usageToday(req.user.id) >= plan.tools_limit) return res.status(402).json({ error: 'limit_reached', plan: plan.code, limit: plan.tools_limit });
  if (creditBalance(req.user.id) <= 0) return res.status(402).json({ error: 'no_credits' });
  const lang = (b.lang || req.user.preferred_lang || 'ar') === 'en' ? 'en' : 'ar';
  const input = typeof b.input === 'object' && b.input ? b.input : {};
  let md = docgen.renderDocument(kind, input, lang);
  let engine = 'local';
  if (ai.aiEnabled()) {
    try {
      const sys = lang === 'ar' ? 'أنت محرر عقود وعروض أعمال محترف. حسّن الصياغة بالعربية مع الحفاظ على كل الأرقام والحقائق كما هي دون زيادة. أعد المستند كاملًا بصيغة Markdown.' : 'You are a professional business document editor. Improve the wording in English while keeping every number and fact exactly as given. Return the full document in Markdown.';
      const polished = await ai.chat([{ role: 'system', content: sys }, { role: 'user', content: md }], { maxTokens: 2500 });
      if (polished) { md = polished; engine = 'ai'; }
    } catch (e) { /* keep local document; engine stays local */ }
  }
  const title = docgen.docTitle(kind, input, lang);
  const info = db.prepare('INSERT INTO documents (user_id, kind, title, input, content_md, engine) VALUES (?,?,?,?,?,?)')
    .run(req.user.id, kind, title, JSON.stringify(input).slice(0, 4000), md, engine);
  addCredits(req.user.id, -1, `doc:${kind}`);
  db.prepare('INSERT INTO ai_usage (user_id, action, tool, credits_used) VALUES (?,?,?,1)').run(req.user.id, 'doc', kind);
  res.json({ ok: true, id: info.lastInsertRowid, title, content_md: md, engine, remaining_credits: creditBalance(req.user.id) });
});
router.get('/documents/:id', requireAuth, (req, res) => {
  const d = db.prepare('SELECT * FROM documents WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!d) return res.status(404).json({ error: 'not_found' });
  res.json({ document: d });
});
router.put('/documents/:id', requireAuth, (req, res) => {
  const b = req.body || {};
  const content = String(b.content_md || '').slice(0, 20000);
  if (!content.trim()) return res.status(400).json({ error: 'content_required' });
  db.prepare(`UPDATE documents SET title=COALESCE(?,title), content_md=?, updated_at=datetime('now') WHERE id=? AND user_id=?`)
    .run(b.title ? String(b.title).slice(0, 200) : null, content, req.params.id, req.user.id);
  res.json({ ok: true });
});
router.delete('/documents/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM documents WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

// Workspaces (P9): multi-tenant orgs on the existing organizations/org_members schema
function orgRole(orgId, userId) {
  const r = db.prepare('SELECT role FROM org_members WHERE org_id=? AND user_id=?').get(orgId, userId);
  return r ? r.role : null;
}
router.get('/workspaces', requireAuth, (req, res) => {
  const items = db.prepare(`SELECT o.id, o.name, o.created_at, m.role,
    (SELECT COUNT(*) FROM org_members WHERE org_id=o.id) AS member_count,
    (SELECT COUNT(*) FROM business_projects WHERE org_id=o.id) AS project_count
    FROM organizations o JOIN org_members m ON m.org_id=o.id WHERE m.user_id=? ORDER BY o.created_at DESC`).all(req.user.id);
  res.json({ items });
});
router.post('/workspaces', requireAuth, (req, res) => {
  const name = String((req.body || {}).name || '').trim().slice(0, 100);
  if (!name) return res.status(400).json({ error: 'name_required' });
  const info = db.prepare('INSERT INTO organizations (owner_id, name) VALUES (?,?)').run(req.user.id, name);
  db.prepare("INSERT INTO org_members (org_id, user_id, role) VALUES (?,?,'owner')").run(info.lastInsertRowid, req.user.id);
  res.json({ ok: true, id: info.lastInsertRowid });
});
router.get('/workspaces/:id', requireAuth, (req, res) => {
  const role = orgRole(req.params.id, req.user.id);
  if (!role) return res.status(404).json({ error: 'not_found' });
  const org = db.prepare('SELECT * FROM organizations WHERE id=?').get(req.params.id);
  const members = db.prepare('SELECT m.user_id, m.role, u.name, u.email FROM org_members m JOIN users u ON u.id=m.user_id WHERE m.org_id=?').all(req.params.id);
  const projects = db.prepare('SELECT id, title, idea, status, mode, user_id, updated_at FROM business_projects WHERE org_id=? ORDER BY updated_at DESC').all(req.params.id);
  const myProjects = db.prepare('SELECT id, title FROM business_projects WHERE user_id=? AND org_id IS NULL ORDER BY updated_at DESC').all(req.user.id);
  res.json({ org, role, members, projects, my_projects: myProjects });
});
router.post('/workspaces/:id/members', requireAuth, (req, res) => {
  const role = orgRole(req.params.id, req.user.id);
  if (role !== 'owner' && role !== 'admin') return res.status(403).json({ error: 'forbidden' });
  const email = String((req.body || {}).email || '').trim().toLowerCase();
  const u = db.prepare("SELECT id, name FROM users WHERE email=? AND status='active'").get(email);
  if (!u) return res.status(404).json({ error: 'user_not_found' });
  const role2 = (req.body || {}).role === 'admin' ? 'admin' : 'member';
  db.prepare('INSERT INTO org_members (org_id, user_id, role) VALUES (?,?,?) ON CONFLICT(org_id, user_id) DO NOTHING').run(req.params.id, u.id, role2);
  db.prepare('INSERT INTO notifications (user_id, kind, title, body) VALUES (?,?,?,?)').run(u.id, 'workspace', 'أُضفبت إلى مساحة عمل', `تمت إضافتك إلى مساحة عمل #${req.params.id}`);
  res.json({ ok: true, added: u.name });
});
router.delete('/workspaces/:id/members/:userId', requireAuth, (req, res) => {
  const role = orgRole(req.params.id, req.user.id);
  if (role !== 'owner' && role !== 'admin') return res.status(403).json({ error: 'forbidden' });
  if (Number(req.params.userId) === req.user.id && role === 'owner') return res.status(400).json({ error: 'cannot_remove_owner' });
  db.prepare('DELETE FROM org_members WHERE org_id=? AND user_id=?').run(req.params.id, req.params.userId);
  res.json({ ok: true });
});
router.post('/workspaces/:id/attach', requireAuth, (req, res) => {
  if (!orgRole(req.params.id, req.user.id)) return res.status(404).json({ error: 'not_found' });
  const pid = Number((req.body || {}).project_id);
  const info = db.prepare('UPDATE business_projects SET org_id=? WHERE id=? AND user_id=?').run(req.params.id, pid, req.user.id);
  if (!info.changes) return res.status(404).json({ error: 'project_not_found' });
  res.json({ ok: true });
});

// Skills economy (P8): profiles, opportunities, matching, community reviews
const skillsLib = require('../lib/skills');
const ROLE_TYPES = ['entrepreneur', 'freelancer', 'professional', 'investor', 'business_owner', 'team'];
const OPP_KINDS = ['project', 'freelance', 'cofounder', 'investment', 'hiring'];

router.get('/skills/profile/me', requireAuth, (req, res) => {
  res.json({ profile: db.prepare('SELECT * FROM skill_profiles WHERE user_id=?').get(req.user.id) || null });
});
router.put('/skills/profile', requireAuth, (req, res) => {
  const b = req.body || {};
  const role = ROLE_TYPES.includes(b.role_type) ? b.role_type : 'freelancer';
  const avail = ['available', 'busy', 'not_available'].includes(b.availability) ? b.availability : 'available';
  const url = String(b.portfolio_url || '').slice(0, 200);
  if (url && !/^https?:\/\//i.test(url)) return res.status(400).json({ error: 'bad_url' });
  db.prepare(`INSERT INTO skill_profiles (user_id, role_type, title, skills, bio, portfolio_url, availability) VALUES (?,?,?,?,?,?,?)
    ON CONFLICT(user_id) DO UPDATE SET role_type=excluded.role_type, title=excluded.title, skills=excluded.skills, bio=excluded.bio,
    portfolio_url=excluded.portfolio_url, availability=excluded.availability, updated_at=datetime('now')`)
    .run(req.user.id, role, String(b.title || '').slice(0, 120), String(b.skills || '').slice(0, 300), String(b.bio || '').slice(0, 1000), url, avail);
  res.json({ ok: true });
});
router.get('/skills/profiles', requireAuth, (req, res) => {
  const q = String(req.query.q || '').toLowerCase().trim();
  let rows = db.prepare(`SELECT p.*, u.name FROM skill_profiles p JOIN users u ON u.id=p.user_id AND u.status='active' ORDER BY p.updated_at DESC LIMIT 100`).all();
  if (q) rows = rows.filter(r => (r.skills + ' ' + r.title + ' ' + r.name).toLowerCase().includes(q));
  const rated = db.prepare('SELECT profile_user_id, COUNT(*) n, AVG(rating) avg_rating FROM skill_reviews GROUP BY profile_user_id').all();
  const rmap = Object.fromEntries(rated.map(r => [r.profile_user_id, { n: r.n, avg: Math.round(r.avg_rating * 10) / 10 }]));
  res.json({ items: rows.map(r => ({ ...r, reviews: rmap[r.user_id] || { n: 0, avg: 0 } })) });
});
router.get('/skills/profiles/:userId', requireAuth, (req, res) => {
  const p = db.prepare('SELECT p.*, u.name FROM skill_profiles p JOIN users u ON u.id=p.user_id WHERE p.user_id=?').get(req.params.userId);
  if (!p) return res.status(404).json({ error: 'not_found' });
  const reviews = db.prepare('SELECT r.*, u.name AS reviewer_name FROM skill_reviews r JOIN users u ON u.id=r.reviewer_user_id WHERE r.profile_user_id=? ORDER BY r.created_at DESC LIMIT 50').all(p.user_id);
  res.json({ profile: p, reviews });
});
router.post('/skills/reviews', requireAuth, (req, res) => {
  const b = req.body || {};
  const pid = Number(b.profile_user_id);
  const rating = Number(b.rating);
  if (!pid || !(rating >= 1 && rating <= 5)) return res.status(400).json({ error: 'bad_input' });
  if (pid === req.user.id) return res.status(400).json({ error: 'cannot_review_self' });
  if (!db.prepare('SELECT user_id FROM skill_profiles WHERE user_id=?').get(pid)) return res.status(404).json({ error: 'not_found' });
  db.prepare(`INSERT INTO skill_reviews (profile_user_id, reviewer_user_id, rating, body) VALUES (?,?,?,?)
    ON CONFLICT(profile_user_id, reviewer_user_id) DO UPDATE SET rating=excluded.rating, body=excluded.body, created_at=datetime('now')`)
    .run(pid, req.user.id, rating, String(b.body || '').slice(0, 500));
  res.json({ ok: true });
});
router.get('/skills/opportunities', requireAuth, (req, res) => {
  const rows = db.prepare(`SELECT o.*, u.name AS owner_name FROM opportunities o JOIN users u ON u.id=o.user_id WHERE o.status='open' ORDER BY o.created_at DESC LIMIT 100`).all();
  res.json({ items: rows });
});
router.post('/skills/opportunities', requireAuth, (req, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim().slice(0, 150);
  if (!title) return res.status(400).json({ error: 'title_required' });
  const kind = OPP_KINDS.includes(b.kind) ? b.kind : 'project';
  const info = db.prepare('INSERT INTO opportunities (user_id, kind, title, description, skills_needed, budget_text) VALUES (?,?,?,?,?,?)')
    .run(req.user.id, kind, title, String(b.description || '').slice(0, 1000), String(b.skills_needed || '').slice(0, 300), String(b.budget_text || '').slice(0, 100));
  res.json({ ok: true, id: info.lastInsertRowid });
});
router.put('/skills/opportunities/:id', requireAuth, (req, res) => {
  const st = (req.body || {}).status === 'closed' ? 'closed' : 'open';
  db.prepare(`UPDATE opportunities SET status=?, updated_at=datetime('now') WHERE id=? AND user_id=?`).run(st, req.params.id, req.user.id);
  res.json({ ok: true });
});
router.delete('/skills/opportunities/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM opportunities WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});
// Matching: deterministic skill overlap (lib/skills.js), no fake AI scores
router.get('/skills/opportunities/:id/matches', requireAuth, (req, res) => {
  const opp = db.prepare('SELECT * FROM opportunities WHERE id=?').get(req.params.id);
  if (!opp) return res.status(404).json({ error: 'not_found' });
  const profiles = db.prepare(`SELECT p.*, u.name FROM skill_profiles p JOIN users u ON u.id=p.user_id AND u.status='active' AND p.availability='available'`).all();
  res.json({ matches: skillsLib.rankProfiles(opp, profiles).slice(0, 20), method: 'skill_overlap' });
});
router.get('/skills/profile/matches', requireAuth, (req, res) => {
  const p = db.prepare('SELECT * FROM skill_profiles WHERE user_id=?').get(req.user.id);
  if (!p) return res.status(404).json({ error: 'no_profile' });
  const opps = db.prepare(`SELECT o.*, u.name AS owner_name FROM opportunities o JOIN users u ON u.id=o.user_id WHERE o.status='open'`).all();
  res.json({ matches: skillsLib.rankOpportunities(p, opps).slice(0, 20), method: 'skill_overlap' });
});

// Projects CRUD

router.get('/advisor/messages', requireAuth, (req, res) => {
  const items = db.prepare('SELECT id, role, message, created_at FROM ai_conversations WHERE user_id=? ORDER BY id DESC LIMIT 50').all(req.user.id);
  res.json({ items: items.reverse(), ai: ai.aiEnabled() });
});
router.post('/advisor/message', requireAuth, rateLimit({ windowMs: 60000, max: 15, keyFn: r => String(r.user.id) }), async (req, res) => {
  const message = String((req.body || {}).message || '').trim().slice(0, 2000);
  if (!message) return res.status(400).json({ error: 'message_required' });
  const lang = ((req.body || {}).lang || req.user.preferred_lang || 'ar') === 'en' ? 'en' : 'ar';
  if (!ai.aiEnabled()) return res.status(503).json({ error: 'advisor_setup_required', detail: 'AI_API_KEY not configured' });
  const { creditBalance, addCredits } = require('../lib/auth');
  if (creditBalance(req.user.id) <= 0) return res.status(402).json({ error: 'no_credits' });
  db.prepare('INSERT INTO ai_conversations (user_id, role, message) VALUES (?,?,?)').run(req.user.id, 'user', message);
  const projects = db.prepare('SELECT title, idea, status FROM business_projects WHERE user_id=? ORDER BY updated_at DESC LIMIT 5').all(req.user.id);
  const saved = db.prepare('SELECT title, tool_code FROM saved_tools WHERE user_id=? ORDER BY created_at DESC LIMIT 5').all(req.user.id);
  const openTasks = db.prepare('SELECT title, due_date FROM tasks WHERE user_id=? AND done=0 ORDER BY due_date LIMIT 5').all(req.user.id);
  const history = db.prepare('SELECT role, message FROM ai_conversations WHERE user_id=? ORDER BY id DESC LIMIT 11').all(req.user.id).reverse();
  const sys = (lang === 'ar'
    ? 'أنت مستشار أعمال ذكي داخل منصة AUTO BUSINESS AI. أجب بالعربية بشكل عملي ومحدد وقابل للتنفيذ. استخدم سياق المستخدم عندما يكون مفيدًا. لا تعد بأرباح ولا تختلق أرقام سوق؛ وضّح الافتراضات.'
    : 'You are the AI business advisor inside AUTO BUSINESS AI. Answer in English, practical, specific, actionable. Use the user context when helpful. Never promise profits or invent market figures; state assumptions.')
    + `\nUser context: name=${req.user.name || ''}, projects=${JSON.stringify(projects)}, recent_work=${JSON.stringify(saved)}, open_tasks=${JSON.stringify(openTasks)}`;
  try {
    const reply = await ai.chat([{ role: 'system', content: sys }, ...history.map(m => ({ role: m.role, content: m.message }))], { maxTokens: 1200 });
    if (!reply) throw new Error('empty reply from provider');
    db.prepare('INSERT INTO ai_conversations (user_id, role, message) VALUES (?,?,?)').run(req.user.id, 'assistant', reply);
    addCredits(req.user.id, -1, 'advisor');
    db.prepare("INSERT INTO ai_usage (user_id, action, tool, credits_used) VALUES (?,?,'advisor',1)").run(req.user.id, 'advisor');
    res.json({ ok: true, reply, engine: 'ai', remaining_credits: creditBalance(req.user.id) });
  } catch (e) {
    res.status(502).json({ error: 'advisor_unavailable', detail: String(e.message || e).slice(0, 150) });
  }
});

// Multi-agent board (P7): CEO/CFO/CMO/COO coordinated analysis - recommendations only
const board = require('../lib/board');
router.post('/board/run', requireAuth, rateLimit({ windowMs: 60000, max: 6, keyFn: r => String(r.user.id) }), async (req, res) => {
  const plan = activePlan(req.user.id);
  if (plan.generations_limit >= 0 && usageToday(req.user.id) >= plan.generations_limit) return res.status(402).json({ error: 'limit_reached', plan: plan.code, limit: plan.generations_limit });
  if (creditBalance(req.user.id) <= 0) return res.status(402).json({ error: 'no_credits' });
  const b = req.body || {};
  const lang = (b.lang || req.user.preferred_lang || 'ar') === 'en' ? 'en' : 'ar';
  const input = {};
  ['business', 'stage', 'challenge', 'market', 'notes'].forEach(k => { if (b.input && b.input[k]) input[k] = String(b.input[k]).slice(0, 500); });
  if (!input.business) return res.status(400).json({ error: 'missing_field', field: 'business' });
  const chatFn = ai.aiEnabled() ? (msgs, maxTokens) => ai.chat(msgs, { maxTokens }) : null;
  const out = await board.runBoard(input, lang, chatFn);
  addCredits(req.user.id, -1, 'board');
  db.prepare('INSERT INTO ai_usage (user_id, action, tool, credits_used) VALUES (?,?,?,1)').run(req.user.id, 'mode', 'board');
  const result = { title: (lang === 'ar' ? 'مجلس الإدارة: ' : 'Board of Agents: ') + input.business.slice(0, 60), sections: out.sections, engine: out.engine, generated_at: new Date().toISOString() };
  db.prepare('INSERT INTO saved_tools (user_id, tool_code, title, input, output) VALUES (?,?,?,?,?)').run(req.user.id, 'board', result.title, JSON.stringify(input), JSON.stringify(result));
  res.json({ ok: true, result, remaining_credits: creditBalance(req.user.id) });
});

router.get('/crm', requireAuth, (req, res) => {
  const contacts = db.prepare('SELECT * FROM crm_contacts WHERE user_id=? ORDER BY updated_at DESC LIMIT 300').all(req.user.id);
  const today = new Date().toISOString().slice(0, 10);
  const summary = { total: contacts.length, by_stage: {}, pipeline_value: 0, followups_due: [] };
  for (const c of contacts) {
    summary.by_stage[c.stage] = (summary.by_stage[c.stage] || 0) + 1;
    if (c.stage !== 'lost' && c.stage !== 'customer') summary.pipeline_value += c.value_est;
    if (c.next_followup && c.next_followup <= today && c.stage !== 'lost' && c.stage !== 'customer') summary.followups_due.push({ id: c.id, name: c.name, next_followup: c.next_followup });
  }
  res.json({ contacts, summary });
});
router.post('/crm', requireAuth, (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim().slice(0, 120);
  if (!name) return res.status(400).json({ error: 'name_required' });
  const stage = ['lead', 'contacted', 'negotiation', 'customer', 'lost'].includes(b.stage) ? b.stage : 'lead';
  const info = db.prepare("INSERT INTO crm_contacts (user_id, name, phone, email, stage, value_est, source, notes, next_followup) VALUES (?,?,?,?,?,?,?,?,?)")
    .run(req.user.id, name, String(b.phone || '').slice(0, 40), String(b.email || '').slice(0, 120), stage,
      Math.max(0, Number(b.value_est) || 0), String(b.source || '').slice(0, 60), String(b.notes || '').slice(0, 500),
      /^\d{4}-\d{2}-\d{2}$/.test(b.next_followup || '') ? b.next_followup : null);
  res.json({ ok: true, id: info.lastInsertRowid });
});
router.put('/crm/:id', requireAuth, (req, res) => {
  const b = req.body || {};
  const stage = ['lead', 'contacted', 'negotiation', 'customer', 'lost'].includes(b.stage) ? b.stage : null;
  db.prepare(`UPDATE crm_contacts SET name=COALESCE(?,name), phone=COALESCE(?,phone), email=COALESCE(?,email), stage=COALESCE(?,stage),
    value_est=COALESCE(?,value_est), notes=COALESCE(?,notes), next_followup=?, updated_at=datetime('now') WHERE id=? AND user_id=?`)
    .run(b.name ?? null, b.phone ?? null, b.email ?? null, stage, b.value_est != null ? Math.max(0, Number(b.value_est) || 0) : null,
      b.notes ?? null, /^\d{4}-\d{2}-\d{2}$/.test(b.next_followup || '') ? b.next_followup : null, req.params.id, req.user.id);
  res.json({ ok: true });
});
router.delete('/crm/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM crm_contacts WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

router.get('/finance', requireAuth, (req, res) => {
  const month = req.query.month;
  const entries = month
    ? db.prepare("SELECT * FROM finance_entries WHERE user_id=? AND strftime('%Y-%m', entry_date)=? ORDER BY entry_date DESC, id DESC LIMIT 200").all(req.user.id, month)
    : db.prepare('SELECT * FROM finance_entries WHERE user_id=? ORDER BY entry_date DESC, id DESC LIMIT 200').all(req.user.id);
  const totals = db.prepare("SELECT COALESCE(SUM(CASE WHEN kind='revenue' THEN amount END),0) AS revenue, COALESCE(SUM(CASE WHEN kind='expense' THEN amount END),0) AS expenses FROM finance_entries WHERE user_id=?").get(req.user.id);
  const monthly = db.prepare("SELECT strftime('%Y-%m', entry_date) AS month, COALESCE(SUM(CASE WHEN kind='revenue' THEN amount END),0) AS revenue, COALESCE(SUM(CASE WHEN kind='expense' THEN amount END),0) AS expenses FROM finance_entries WHERE user_id=? GROUP BY 1 ORDER BY 1 DESC LIMIT 6").all(req.user.id);
  res.json({ entries, totals: { ...totals, net: totals.revenue - totals.expenses }, monthly: monthly.reverse() });
});
router.post('/finance', requireAuth, (req, res) => {
  const b = req.body || {};
  const kind = b.kind === 'expense' ? 'expense' : b.kind === 'revenue' ? 'revenue' : null;
  const amount = Number(b.amount);
  if (!kind) return res.status(400).json({ error: 'bad_kind' });
  if (!(amount > 0) || amount > 1e9) return res.status(400).json({ error: 'bad_amount' });
  const info = db.prepare('INSERT INTO finance_entries (user_id, kind, amount, category, note, entry_date) VALUES (?,?,?,?,?,?)')
    .run(req.user.id, kind, amount, String(b.category || 'عام').slice(0, 60), String(b.note || '').slice(0, 300), /^\d{4}-\d{2}-\d{2}$/.test(b.entry_date || '') ? b.entry_date : new Date().toISOString().slice(0, 10));
  res.json({ ok: true, id: info.lastInsertRowid });
});
router.delete('/finance/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM finance_entries WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

router.get('/projects', requireAuth, (req, res) => {
  res.json({ projects: db.prepare('SELECT id,title,idea,mode,status,country,city,industry,currency,created_at,updated_at FROM business_projects WHERE user_id=? ORDER BY updated_at DESC').all(req.user.id) });
});
router.post('/projects', requireAuth, (req, res) => {
  const plan = activePlan(req.user.id);
  if (plan.projects_limit >= 0) {
    const c = db.prepare(`SELECT COUNT(*) c FROM business_projects WHERE user_id=? AND status!='archived'`).get(req.user.id).c;
    if (c >= plan.projects_limit) return res.status(402).json({ error: 'project_limit', plan: plan.code, limit: plan.projects_limit });
  }
  const { title, idea, mode, country, city, industry, currency, target_market, content } = req.body || {};
  if (!title) return res.status(400).json({ error: 'title_required' });
  const info = db.prepare('INSERT INTO business_projects (user_id,title,idea,mode,country,city,industry,currency,target_market,content) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(req.user.id, String(title).slice(0, 200), idea || '', mode || 'quick', country || null, city || null, industry || null, currency || null, target_market || null, JSON.stringify(content || {}));
  res.json({ ok: true, id: info.lastInsertRowid });
});
router.get('/projects/:id', requireAuth, (req, res) => {
  const p = db.prepare('SELECT * FROM business_projects WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!p) return res.status(404).json({ error: 'not_found' });
  p.content = JSON.parse(p.content || '{}');
  res.json({ project: p });
});
router.put('/projects/:id', requireAuth, (req, res) => {
  const p = db.prepare('SELECT id FROM business_projects WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!p) return res.status(404).json({ error: 'not_found' });
  const { title, idea, status, content, country, city, industry, currency, target_market } = req.body || {};
  db.prepare(`UPDATE business_projects SET title=COALESCE(?,title), idea=COALESCE(?,idea), status=COALESCE(?,status),
    country=COALESCE(?,country), city=COALESCE(?,city), industry=COALESCE(?,industry), currency=COALESCE(?,currency),
    target_market=COALESCE(?,target_market), content=COALESCE(?,content), updated_at=datetime('now') WHERE id=?`)
    .run(title ?? null, idea ?? null, ['draft','active','archived'].includes(status) ? status : null, country ?? null, city ?? null, industry ?? null, currency ?? null, target_market ?? null, content ? JSON.stringify(content) : null, p.id);
  res.json({ ok: true });
});
router.delete('/projects/:id', requireAuth, (req, res) => {
  const info = db.prepare('DELETE FROM business_projects WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  res.json({ ok: info.changes > 0 });
});

// Saved tool outputs
router.post('/saved-tools', requireAuth, (req, res) => {
  const { tool_code, title, input, output } = req.body || {};
  if (!tool_code) return res.status(400).json({ error: 'tool_code_required' });
  const info = db.prepare('INSERT INTO saved_tools (user_id, tool_code, title, input, output) VALUES (?,?,?,?,?)')
    .run(req.user.id, tool_code, title || tool_code, JSON.stringify(input || {}), JSON.stringify(output || {}));
  res.json({ ok: true, id: info.lastInsertRowid });
});
router.get('/saved-tools', requireAuth, (req, res) => {
  res.json({ items: db.prepare('SELECT id,tool_code,title,created_at FROM saved_tools WHERE user_id=? ORDER BY created_at DESC LIMIT 100').all(req.user.id) });
});

// Tasks
router.get('/tasks', requireAuth, (req, res) => res.json({ tasks: db.prepare('SELECT * FROM tasks WHERE user_id=? ORDER BY done, due_date').all(req.user.id) }));
router.post('/tasks', requireAuth, (req, res) => {
  const { title, project_id, due_date } = req.body || {};
  if (!title) return res.status(400).json({ error: 'title_required' });
  const info = db.prepare('INSERT INTO tasks (user_id, project_id, title, due_date) VALUES (?,?,?,?)').run(req.user.id, project_id || null, String(title).slice(0, 200), due_date || null);
  res.json({ ok: true, id: info.lastInsertRowid });
});
router.put('/tasks/:id', requireAuth, (req, res) => {
  db.prepare('UPDATE tasks SET done=?, title=COALESCE(?,title) WHERE id=? AND user_id=?').run(req.body.done ? 1 : 0, req.body.title ?? null, req.params.id, req.user.id);
  res.json({ ok: true });
});

// Notifications
router.get('/notifications', requireAuth, (req, res) => res.json({ items: db.prepare('SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50').all(req.user.id), email_enabled: Boolean(getSetting('smtp_host', '')) }));
router.post('/notifications/read', requireAuth, (req, res) => { db.prepare('UPDATE notifications SET read=1 WHERE user_id=?').run(req.user.id); res.json({ ok: true }); });

// Support
router.get('/support/tickets', requireAuth, (req, res) => res.json({ tickets: db.prepare('SELECT * FROM support_tickets WHERE user_id=? ORDER BY updated_at DESC').all(req.user.id) }));
router.post('/support/tickets', requireAuth, (req, res) => {
  const { subject, body } = req.body || {};
  if (!subject || !body) return res.status(400).json({ error: 'subject_and_body_required' });
  const info = db.prepare('INSERT INTO support_tickets (user_id, subject) VALUES (?,?)').run(req.user.id, String(subject).slice(0, 200));
  db.prepare('INSERT INTO ticket_messages (ticket_id, sender_id, body) VALUES (?,?,?)').run(info.lastInsertRowid, req.user.id, body);
  res.json({ ok: true, id: info.lastInsertRowid });
});
router.get('/support/tickets/:id/messages', requireAuth, (req, res) => {
  const t = db.prepare('SELECT * FROM support_tickets WHERE id=?').get(req.params.id);
  if (!t || (t.user_id !== req.user.id && req.user.role !== 'admin')) return res.status(404).json({ error: 'not_found' });
  const messages = db.prepare('SELECT m.id, m.body, m.created_at, u.name AS sender_name, u.role AS sender_role FROM ticket_messages m LEFT JOIN users u ON u.id=m.sender_id WHERE m.ticket_id=? ORDER BY m.created_at').all(t.id);
  res.json({ ticket: t, messages });
});
router.post('/support/tickets/:id/messages', requireAuth, (req, res) => {
  const t = db.prepare('SELECT id FROM support_tickets WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!t) return res.status(404).json({ error: 'not_found' });
  db.prepare('INSERT INTO ticket_messages (ticket_id, sender_id, body) VALUES (?,?,?)').run(t.id, req.user.id, String(req.body.body || '').slice(0, 4000));
  db.prepare(`UPDATE support_tickets SET status='open', updated_at=datetime('now') WHERE id=?`).run(t.id);
  res.json({ ok: true });
});
router.get('/kb', (req, res) => {
  res.json({ articles: db.prepare('SELECT slug,title_ar,title_en,body_ar,body_en FROM kb_articles WHERE published=1 ORDER BY id').all() });
});

module.exports = router;
