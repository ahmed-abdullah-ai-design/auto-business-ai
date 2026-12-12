// EDARA | إدارة - Worker API (Cloudflare Pages Functions / Workers).
// Ported from the Express routes; same endpoints and behavior, D1-backed.
import { makeDb } from './dbw.js';
import * as auth from './authw.js';
import * as aiw from './aiw.js';
import reg from '../lib/registry.js';
import docgen from '../lib/docgen.js';
import board from '../lib/board.js';
import skillsLib from '../lib/skills.js';
import copilot from '../lib/copilot.js';
import * as edge from './edge-tts.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---- password reset (owner-assisted, free: no email service needed) ----
async function ensureResetTable(db) {
  await db.run(`CREATE TABLE IF NOT EXISTS password_resets (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, email TEXT, token_hash TEXT, requested_at TEXT DEFAULT CURRENT_TIMESTAMP, expires_at TEXT, used_at TEXT)`);
}
async function ensureGoalsTable(db) {
  await db.run(`CREATE TABLE IF NOT EXISTS goals (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, title TEXT NOT NULL, progress INTEGER NOT NULL DEFAULT 0, due_date TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)`);
}
// ---- Business Copilot storage (created on first use; no migration step needed) ----
let copilotReady = false;
async function ensureCopilotTables(db) {
  if (copilotReady) return;
  await db.run(`CREATE TABLE IF NOT EXISTS copilot_studies (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, title TEXT, idea TEXT, currency TEXT, city TEXT, lang TEXT DEFAULT 'ar',
    inputs TEXT, model TEXT, sections TEXT, engine TEXT DEFAULT 'local', ai_error TEXT, status TEXT DEFAULT 'active',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP)`);
  await db.run(`CREATE TABLE IF NOT EXISTS report_unlocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, study_id INTEGER, payment_id INTEGER,
    status TEXT DEFAULT 'active', created_at TEXT DEFAULT CURRENT_TIMESTAMP)`);
  try { await db.run('ALTER TABLE payments ADD COLUMN kind TEXT'); } catch (e) {}
  copilotReady = true;
}

// Store JSON columns safely: accepts an object, a JSON string, or a double-encoded string.
// Guards the old "[object Object]" bug: a string column that is not valid JSON never reaches the DB as-is.
function asJsonObject(v) {
  if (v === null || v === undefined) return '{}';
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s || s === '[object Object]') return '{}';
    try { const p = JSON.parse(s); return typeof p === 'string' ? asJsonObject(p) : JSON.stringify(p); }
    catch (e) { return JSON.stringify({ text: s.slice(0, 20000) }); }
  }
  if (typeof v === 'object') return JSON.stringify(v);
  return JSON.stringify({ value: v });
}
function parseJson(v, fallback) {
  if (v === null || v === undefined || v === '') return fallback;
  if (typeof v === 'object') return v;
  try { const p = JSON.parse(v); return p === null ? fallback : p; } catch (e) { return fallback; }
}

async function sha256hex(str) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function randomToken() {
  const a = new Uint8Array(32); crypto.getRandomValues(a);
  return [...a].map(b => b.toString(16).padStart(2, '0')).join('');
}

// ---- persistent (D1) rate limiter: works across Worker instances ----
let rlReady = false;
async function rateLimitedDb(db, key, windowMs, max) {
  try {
    if (!rlReady) { await db.run('CREATE TABLE IF NOT EXISTS rate_limits (k TEXT PRIMARY KEY, win INTEGER, c INTEGER)'); rlReady = true; }
    const win = Math.floor(Date.now() / windowMs);
    await db.run('INSERT INTO rate_limits (k, win, c) VALUES (?,?,1) ON CONFLICT(k) DO UPDATE SET c = CASE WHEN win = excluded.win THEN c + 1 ELSE 1 END, win = excluded.win', key, win);
    const r = await db.get('SELECT c FROM rate_limits WHERE k=?', key);
    if (Math.random() < 0.02) { try { await db.run('DELETE FROM rate_limits WHERE win < ?', win - 2); } catch (e) {} }
    return !!r && r.c > max;
  } catch (e) { return false; }
}
// atomic: take 1 credit only if the balance is >= 1 (single SQL statement)
async function spendCredit(db, userId, reason) {
  const r = await db.run('INSERT INTO credits (user_id, delta, reason) SELECT ?, -1, ? WHERE (SELECT COALESCE(SUM(delta),0) FROM credits WHERE user_id=?) >= 1', userId, reason, userId);
  return r.changes > 0;
}

function json(data, status = 200, extraHeaders) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', ...(extraHeaders || {}) };
  return new Response(JSON.stringify(data), { status, headers });
}

// Local generator runner with optional AI enrichment (worker variant of lib/generators.js runGenerator).
async function runGenerator(entry, input, lang, db, env) {
  const result = entry.fn(input || {}, lang);
  result.engine = 'local';
  if (await aiw.aiEnabled(db, env)) {
    try {
      const cfg = await aiw.aiConfig(db, env);
      const sys = lang === 'ar'
        ? 'أنت مستشار أعمال خبير ومتخصص في المشاريع الصغيرة في مصر. اكتب بالعربية المصرية المبسطة والواضحة. كن محددًا وعمليًا: استخدم تفاصيل مشروع المستخدم نفسه (الفكرة، الجمهور، السوق، رأس المال، العملة) وأعط أمثلة وأرقامًا تقريبية بعملته ونصوصًا جاهزة للاستخدام. لا تكرر عناوين النتيجة المحلية ولا تكتب كلامًا عامًا أو حشوًا. استخدم عناوين قصيرة ونقاطًا، وانهِ بخطة عمل لأول 7 أيام. وضّح أن الأرقام تقديرية.'
        : 'You are an expert small-business consultant. Write clear, practical English. Be specific: use the user\'s own project details (idea, audience, market, capital, currency) and give concrete examples, rough numbers in their currency and ready-to-use copy. Do not repeat the local result headings and do not write generic filler. Use short headings and bullets, and end with a 7-day action plan. Say that numbers are estimates.';
      let localSummary = '';
      try { localSummary = JSON.stringify(result.sections).slice(0, 5000); } catch (e) { localSummary = ''; }
      const userMsg = `Task: ${entry.name_en}\nUser inputs: ${JSON.stringify(input || {})}\nLocal template result (for context, do not repeat it): ${localSummary}\n\nWrite the deep-dive section that makes this result specific and actionable for this exact project.`;
      const content = await aiw.chat(cfg, [{ role: 'system', content: sys }, { role: 'user', content: userMsg }], { maxTokens: 1800 });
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

async function grantPlan(db, userId, planId, period) {
  const annual = period === 'annual';
  await db.run(`UPDATE subscriptions SET status='expired', ends_at=datetime('now') WHERE user_id=? AND status='active'`, userId);
  await db.run(`INSERT INTO subscriptions (user_id, plan_id, status, period, ends_at) VALUES (?,?,?,?, datetime('now','${annual ? '+365 days' : '+30 days'}'))`,
    userId, planId, 'active', annual ? 'annual' : 'monthly');
  const plan = await db.get('SELECT * FROM plans WHERE id=?', planId);
  if (plan && plan.credits_monthly > 0) await auth.addCredits(db, userId, plan.credits_monthly, `plan_${plan.code}`);
  await db.run('INSERT INTO notifications (user_id, kind, title, body) VALUES (?,?,?,?)',
    userId, 'billing', 'Subscription activated', `Plan ${plan ? plan.code : ''} is now active.`);
}

async function activatePayment(db, paymentId, newStatus, reviewerId) {
  const pay = await db.get('SELECT * FROM payments WHERE id=?', paymentId);
  if (!pay) return false;
  if (pay.status === 'paid' && newStatus === 'paid') return true;
  await db.run(`UPDATE payments SET status=?, reviewed_by=?, reviewed_at=datetime('now') WHERE id=?`, newStatus, reviewerId, paymentId);
  if (newStatus === 'paid') {
    if (pay.plan_id) await grantPlan(db, pay.user_id, pay.plan_id, pay.period);
    else await unlockReportPayment(db, pay);
  }
  return true;
}

// A one-off report payment (no plan attached) unlocks exactly the study it was bought for.
async function unlockReportPayment(db, pay) {
  const m = String(pay.reference || '').match(/report:(\d+)/);
  if (!m) return false;
  const studyId = Number(m[1]);
  const existing = await db.get(`SELECT id FROM report_unlocks WHERE user_id=? AND study_id=? AND status='active'`, pay.user_id, studyId);
  if (existing) return true;
  await db.run(`INSERT INTO report_unlocks (user_id, study_id, payment_id, status) VALUES (?,?,?,?)`, pay.user_id, studyId, pay.id, 'active');
  await db.run('INSERT INTO notifications (user_id, kind, title, body) VALUES (?,?,?,?)', pay.user_id, 'billing', 'تقرير مدفوع مفتوح', 'تم تأكيد الدفع وفتح تصدير التقرير. / Report export unlocked after payment confirmation.');
  return true;
}

const DEFAULT_PAY_INSTR = [
  'Pay by Vodafone Cash or InstaPay, then enter your name or the phone you paid from below.',
  'Vodafone Cash: [OWNER: ADD YOUR NUMBER IN ADMIN > SETTINGS > manual_payment_instructions]',
  'InstaPay: [OWNER: ADD YOUR INSTAPAY ADDRESS IN ADMIN > SETTINGS > manual_payment_instructions]',
  'ادفع عبر فودافون كاش أو إنستا باي ثم اكتب اسمك أو رقم موبايلك اللي حولت منه بالأسفل. يتم تفعيل خطتك بعد تأكيد التحويل.'
].join('\n');

async function notifyOwner(db, text) {
  try {
    const admins = await db.all(`SELECT id FROM users WHERE role='admin'`);
    for (const ad of admins) await db.run('INSERT INTO notifications (user_id, kind, title, body) VALUES (?,?,?,?)', ad.id, 'billing', 'New payment request', text);
  } catch (e) {}
  try {
    const tok = await auth.getSetting(db, 'telegram_bot_token', '');
    const chat = await auth.getSetting(db, 'telegram_chat_id', '');
    if (tok && chat) await fetch(`https://api.telegram.org/bot${tok}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: 'EDARA: ' + text }) });
  } catch (e) {}
}

async function simplifyPlans(db) {
  if (await auth.getSetting(db, 'plans_egp_v1', '') !== '1') {
    await db.run(`UPDATE plans SET price_monthly=99, price_annual=990 WHERE code='starter'`);
    await db.run(`UPDATE plans SET price_monthly=249, price_annual=2490 WHERE code='professional'`);
    await auth.setSetting(db, 'plans_egp_v1', '1');
  }
  if (await auth.getSetting(db, 'plans_simple_v2', '') === '1') return;
  await db.run(`UPDATE plans SET name_ar='أساسي', name_en='Basic', price_monthly=2, price_annual=20, credits_monthly=100 WHERE code='starter'`);
  await db.run(`UPDATE plans SET name_ar='بلس', name_en='Plus', price_monthly=5, price_annual=50, credits_monthly=500 WHERE code='professional'`);
  await db.run(`UPDATE plans SET generations_limit=10, tools_limit=20, projects_limit=10, credits_monthly=30 WHERE code='free'`);
  await db.run(`UPDATE plans SET active=0 WHERE code IN ('business','enterprise')`);
  await auth.setSetting(db, 'plans_simple_v2', '1');
}

export async function handleApi(request, env) {
  const db = makeDb(env.DB);
  const url = new URL(request.url);
  const path = url.pathname; // starts with /api
  const method = request.method;
  const ip = request.headers.get('CF-Connecting-IP') || '';
  const cookies = auth.parseCookies(request);
  const user = await auth.getUserByToken(db, cookies.ab_session);

  const readBody = async () => {
    try { return await request.json(); } catch { return {}; }
  };

  // global light rate limit
  if (auth.rateLimited(`g:${ip}`, 60000, 300)) return json({ error: 'rate_limited' }, 429);

  // ---- auth ----
  if (path === '/api/auth/register' && method === 'POST') {
    if (await rateLimitedDb(db, `reg:${ip}`, 600000, 10)) return json({ error: 'rate_limited' }, 429);
    const { email, password, name, lang } = await readBody();
    if (!EMAIL_RE.test(String(email || ''))) return json({ error: 'invalid_email' }, 400);
    if (typeof password !== 'string' || password.length < 8) return json({ error: 'password_too_short' }, 400);
    const exists = await db.get('SELECT id FROM users WHERE email=?', email);
    if (exists) return json({ error: 'email_taken' }, 409);
    const userCount = (await db.get('SELECT COUNT(*) c FROM users')).c;
    const role = userCount === 0 ? 'admin' : 'user';
    const info = await db.run('INSERT INTO users (email, password_hash, name, role, preferred_lang, currency) VALUES (?,?,?,?,?,?)',
      email, auth.hashPassword(password), String(name || '').slice(0, 100), role, lang === 'en' ? 'en' : 'ar', 'EGP');
    const uid = info.lastInsertRowid;
    const freePlan = await db.get(`SELECT id FROM plans WHERE code='free'`);
    await db.run('INSERT INTO subscriptions (user_id, plan_id, status, period) VALUES (?,?,?,?)', uid, freePlan.id, 'active', 'monthly');
    await auth.addCredits(db, uid, 30, 'welcome_free_plan');
    await auth.audit(db, uid, 'register', 'user', uid, email, ip);
    const token = await auth.createSession(db, uid);
    return json({ ok: true, role }, 200, { 'Set-Cookie': auth.sessionCookie(token) });
  }

  if (path === '/api/auth/login' && method === 'POST') {
    if (await rateLimitedDb(db, `lgi:${ip}`, 600000, 20)) return json({ error: 'rate_limited' }, 429);
    const { email, password } = await readBody();
    if (await rateLimitedDb(db, `lge:${String(email || '').toLowerCase().slice(0, 100)}`, 600000, 8)) return json({ error: 'rate_limited' }, 429);
    const u = await db.get('SELECT * FROM users WHERE email=? AND status=?', String(email || ''), 'active');
    if (!u || !auth.checkPassword(String(password || ''), u.password_hash)) return json({ error: 'invalid_credentials' }, 401);
    await auth.audit(db, u.id, 'login', 'user', u.id, '', ip);
    const token = await auth.createSession(db, u.id);
    return json({ ok: true, role: u.role }, 200, { 'Set-Cookie': auth.sessionCookie(token) });
  }

  if (path === '/api/auth/forgot' && method === 'POST') {
    if (await rateLimitedDb(db, `fg:${ip}`, 3600000, 5)) return json({ error: 'rate_limited' }, 429);
    const { email } = await readBody();
    await ensureResetTable(db);
    const u = EMAIL_RE.test(String(email || '')) ? await db.get('SELECT id, email FROM users WHERE email=? AND status=?', String(email), 'active') : null;
    if (u) {
      const open = await db.get('SELECT id FROM password_resets WHERE user_id=? AND used_at IS NULL AND requested_at > datetime(\'now\', \'-1 day\') AND token_hash IS NULL', u.id);
      if (!open) {
        await db.run('INSERT INTO password_resets (user_id, email) VALUES (?,?)', u.id, u.email);
        try {
          const admins = await db.all(`SELECT id FROM users WHERE role='admin'`);
          for (const ad of admins) await db.run('INSERT INTO notifications (user_id, kind, title, body) VALUES (?,?,?,?)', ad.id, 'billing', 'طلب استعادة كلمة سر', 'مستخدم طلب استعادة كلمة السر: ' + u.email + ' — افتح الإدارة ← المستخدمون وأنشئ له رابط.');
        } catch (e) {}
      }
    }
    return json({ ok: true });
  }

  if (path === '/api/auth/reset' && method === 'POST') {
    if (await rateLimitedDb(db, `rs:${ip}`, 600000, 10)) return json({ error: 'rate_limited' }, 429);
    const { token, password } = await readBody();
    if (typeof password !== 'string' || password.length < 8) return json({ error: 'password_too_short' }, 400);
    if (!/^[a-f0-9]{64}$/.test(String(token || ''))) return json({ error: 'invalid_token' }, 400);
    await ensureResetTable(db);
    const row = await db.get(`SELECT * FROM password_resets WHERE token_hash=? AND used_at IS NULL AND expires_at > datetime('now')`, await sha256hex(String(token)));
    if (!row) return json({ error: 'invalid_token' }, 400);
    await db.run('UPDATE users SET password_hash=? WHERE id=?', auth.hashPassword(password), row.user_id);
    await db.run(`UPDATE password_resets SET used_at=datetime('now') WHERE id=?`, row.id);
    await db.run('DELETE FROM sessions WHERE user_id=?', row.user_id);
    await auth.audit(db, row.user_id, 'password_reset', 'user', row.user_id, '', ip);
    return json({ ok: true });
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    if (cookies.ab_session) await auth.destroySession(db, cookies.ab_session);
    return json({ ok: true }, 200, { 'Set-Cookie': auth.clearCookie() });
  }

  if (path === '/api/auth/me' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const plan = await auth.activePlan(db, user.id);
    return json({
      id: user.id, email: user.email, name: user.name, role: user.role,
      lang: user.preferred_lang, country: user.country, city: user.city, currency: user.currency,
      plan: { code: plan.code, name_ar: plan.name_ar, name_en: plan.name_en, generations_limit: plan.generations_limit, tools_limit: plan.tools_limit, projects_limit: plan.projects_limit, credits_monthly: plan.credits_monthly },
      credits: await auth.creditBalance(db, user.id),
    });
  }

  if (path === '/api/auth/me' && method === 'PUT') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const { name, lang, country, city, currency } = await readBody();
    await db.run(`UPDATE users SET name=COALESCE(?,name), preferred_lang=COALESCE(?,preferred_lang), country=COALESCE(?,country), city=COALESCE(?,city), currency=COALESCE(?,currency), updated_at=datetime('now') WHERE id=?`,
      name ?? null, (lang === 'ar' || lang === 'en') ? lang : null, country ?? null, city ?? null, currency ?? null, user.id);
    return json({ ok: true });
  }

  // ---- catalog / generation ----
  if (path === '/api/catalog' && method === 'GET') {
    return json({
      tools: reg.TOOLS.map((t) => ({ code: t.code, name_ar: t.name_ar, name_en: t.name_en, inputs: t.inputs })),
      modes: reg.MODES.map((m) => ({ code: m.code, name_ar: m.name_ar, name_en: m.name_en, inputs: m.inputs })),
    });
  }

  const genMatch = path.match(/^\/api\/generate\/(tool|mode)\/([a-z0-9-]+)$/);
  if (genMatch && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    if (auth.rateLimited(`gen:${user.id}`, 60000, 30)) return json({ error: 'rate_limited' }, 429);
    const kind = genMatch[1];
    const entry = kind === 'tool' ? reg.toolByCode[genMatch[2]] : reg.modeByCode[genMatch[2]];
    if (!entry) return json({ error: kind === 'tool' ? 'unknown_tool' : 'unknown_mode' }, 404);
    try {
      const body = await readBody();
      const plan = await auth.activePlan(db, user.id);
      const lang = body.lang || user.preferred_lang || 'ar';
      const limit = kind === 'mode' ? plan.generations_limit : plan.tools_limit;
      if (limit >= 0) {
        const used = (await db.get(`SELECT COUNT(*) c FROM ai_usage WHERE user_id=? AND action=? AND date(created_at)=date('now')`, user.id, kind)).c;
        if (used >= limit) return json({ error: 'limit_reached', plan: plan.code, limit }, 402);
      }
      for (const f of entry.inputs) {
        if (f.required && !(body.input || {})[f.key]) return json({ error: 'missing_field', field: f.key }, 400);
      }
      if (!(await spendCredit(db, user.id, `${kind}:${entry.code}`))) return json({ error: 'no_credits' }, 402);
      let result;
      try { result = await runGenerator(entry, body.input || {}, lang === 'en' ? 'en' : 'ar', db, env); }
      catch (e) { await auth.addCredits(db, user.id, 1, `refund:${kind}:${entry.code}`); throw e; }
      await db.run('INSERT INTO ai_usage (user_id, action, tool, credits_used) VALUES (?,?,?,1)', user.id, kind, entry.code);
      return json({ ok: true, result, remaining_credits: await auth.creditBalance(db, user.id) });
    } catch (e) {
      return json({ error: 'generation_failed', detail: String(e.message || e).slice(0, 200) }, 500);
    }
  }

  // ---- AI business advisor ----
  if (path === '/api/advisor/messages' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const items = await db.all('SELECT id, role, message, created_at FROM ai_conversations WHERE user_id=? ORDER BY id DESC LIMIT 50', user.id);
    return json({ items: items.reverse(), ai: await aiw.aiEnabled(db, env) });
  }
  if (path === '/api/advisor/message' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    if (auth.rateLimited(`adv:${user.id}`, 60000, 15)) return json({ error: 'rate_limited' }, 429);
    const body = await readBody();
    const message = String(body.message || '').trim().slice(0, 2000);
    if (!message) return json({ error: 'message_required' }, 400);
    const lang = (body.lang || user.preferred_lang || 'ar') === 'en' ? 'en' : 'ar';
    if (!(await aiw.aiEnabled(db, env))) return json({ error: 'advisor_setup_required', detail: 'AI_API_KEY not configured' }, 503);
    if (!(await spendCredit(db, user.id, 'advisor'))) return json({ error: 'no_credits' }, 402);
    await db.run('INSERT INTO ai_conversations (user_id, role, message) VALUES (?,?,?)', user.id, 'user', message);
    const projects = await db.all('SELECT title, idea, status FROM business_projects WHERE user_id=? ORDER BY updated_at DESC LIMIT 5', user.id);
    const saved = await db.all('SELECT title, tool_code FROM saved_tools WHERE user_id=? ORDER BY created_at DESC LIMIT 5', user.id);
    const openTasks = await db.all('SELECT title, due_date FROM tasks WHERE user_id=? AND done=0 ORDER BY due_date LIMIT 5', user.id);
    const history = (await db.all('SELECT role, message FROM ai_conversations WHERE user_id=? ORDER BY id DESC LIMIT 11', user.id)).reverse();
    const sys = (lang === 'ar'
      ? 'أنت مستشار أعمال ذكي داخل منصة EDARA | إدارة. أجب بالعربية بشكل عملي ومحدد وقابل للتنفيذ. استخدم سياق المستخدم (مشاريعه ومهامه) عندما يكون مفيدًا. لا تعد بأرباح ولا تختلق أرقام سوق؛ وضّح الافتراضات.'
      : 'You are the AI business advisor inside EDARA. Answer in English, practical, specific, actionable. Use the user context (projects, tasks) when helpful. Never promise profits or invent market figures; state assumptions.')
      + `\nUser context: name=${user.name || ''}, plan=${user.plan_code || 'free'}, projects=${JSON.stringify(projects)}, recent_work=${JSON.stringify(saved)}, open_tasks=${JSON.stringify(openTasks)}`;
    try {
      const cfg = await aiw.aiConfig(db, env);
      const reply = await aiw.chat(cfg, [{ role: 'system', content: sys }, ...history.map((m) => ({ role: m.role, content: m.message }))], { maxTokens: 1200 });
      if (!reply) throw new Error('empty reply from provider');
      await db.run('INSERT INTO ai_conversations (user_id, role, message) VALUES (?,?,?)', user.id, 'assistant', reply);
      await db.run("INSERT INTO ai_usage (user_id, action, tool, credits_used) VALUES (?,?,'advisor',1)", user.id, 'advisor');
      return json({ ok: true, reply, engine: 'ai', remaining_credits: await auth.creditBalance(db, user.id) });
    } catch (e) {
      await auth.addCredits(db, user.id, 1, 'refund:advisor');
      return json({ error: 'advisor_unavailable', detail: String(e.message || e).slice(0, 150) }, 502);
    }
  }

  // ---- multi-agent board (P7): CEO/CFO/CMO/COO coordinated analysis - recommendations only ----
  if (path === '/api/board/run' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    if (auth.rateLimited(`board:${user.id}`, 60000, 6)) return json({ error: 'rate_limited' }, 429);
    const plan = await auth.activePlan(db, user.id);
    if (plan.generations_limit >= 0) {
      const used = (await db.get(`SELECT COUNT(*) c FROM ai_usage WHERE user_id=? AND date(created_at)=date('now')`, user.id)).c;
      if (used >= plan.generations_limit) return json({ error: 'limit_reached', plan: plan.code, limit: plan.generations_limit }, 402);
    }
    const body = await readBody();
    const lang = (body.lang || user.preferred_lang || 'ar') === 'en' ? 'en' : 'ar';
    const input = {};
    ['business', 'stage', 'challenge', 'market', 'notes'].forEach((k) => { if (body.input && body.input[k]) input[k] = String(body.input[k]).slice(0, 500); });
    if (!input.business) return json({ error: 'missing_field', field: 'business' }, 400);
    if (!(await spendCredit(db, user.id, 'board'))) return json({ error: 'no_credits' }, 402);
    const aiOn = await aiw.aiEnabled(db, env);
    const chatFn = aiOn ? async (msgs, maxTokens) => { const cfg = await aiw.aiConfig(db, env); return aiw.chat(cfg, msgs, { maxTokens }); } : null;
    let out;
    try { out = await board.runBoard(input, lang, chatFn); } catch (e) { await auth.addCredits(db, user.id, 1, 'refund:board'); throw e; }
    await db.run('INSERT INTO ai_usage (user_id, action, tool, credits_used) VALUES (?,?,?,1)', user.id, 'mode', 'board');
    const result = { title: (lang === 'ar' ? 'مجلس الإدارة: ' : 'Board of Agents: ') + input.business.slice(0, 60), sections: out.sections, engine: out.engine, generated_at: new Date().toISOString() };
    await db.run('INSERT INTO saved_tools (user_id, tool_code, title, input, output) VALUES (?,?,?,?,?)', user.id, 'board', result.title, JSON.stringify(input), JSON.stringify(result));
    return json({ ok: true, result, remaining_credits: await auth.creditBalance(db, user.id) });
  }

  // ---- CRM & sales (real user-entered data only) ----
  if (path === '/api/crm' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const contacts = await db.all('SELECT * FROM crm_contacts WHERE user_id=? ORDER BY updated_at DESC LIMIT 300', user.id);
    const today = new Date().toISOString().slice(0, 10);
    const summary = { total: contacts.length, by_stage: {}, pipeline_value: 0, followups_due: [] };
    for (const c of contacts) {
      summary.by_stage[c.stage] = (summary.by_stage[c.stage] || 0) + 1;
      if (c.stage !== 'lost' && c.stage !== 'customer') summary.pipeline_value += c.value_est;
      if (c.next_followup && c.next_followup <= today && c.stage !== 'lost' && c.stage !== 'customer') summary.followups_due.push({ id: c.id, name: c.name, next_followup: c.next_followup });
    }
    return json({ contacts, summary });
  }
  if (path === '/api/crm' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const body = await readBody();
    const name = String(body.name || '').trim().slice(0, 120);
    if (!name) return json({ error: 'name_required' }, 400);
    const stage = ['lead', 'contacted', 'negotiation', 'customer', 'lost'].includes(body.stage) ? body.stage : 'lead';
    const info = await db.run("INSERT INTO crm_contacts (user_id, name, phone, email, stage, value_est, source, notes, next_followup) VALUES (?,?,?,?,?,?,?,?,?)",
      user.id, name, String(body.phone || '').slice(0, 40), String(body.email || '').slice(0, 120), stage,
      Math.max(0, Number(body.value_est) || 0), String(body.source || '').slice(0, 60), String(body.notes || '').slice(0, 500),
      /^\d{4}-\d{2}-\d{2}$/.test(body.next_followup || '') ? body.next_followup : null);
    return json({ ok: true, id: info.lastInsertRowid });
  }
  const crmMatch = path.match(/^\/api\/crm\/(\d+)$/);
  if (crmMatch && method === 'PUT') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const body = await readBody();
    const stage = ['lead', 'contacted', 'negotiation', 'customer', 'lost'].includes(body.stage) ? body.stage : null;
    await db.run(`UPDATE crm_contacts SET name=COALESCE(?,name), phone=COALESCE(?,phone), email=COALESCE(?,email), stage=COALESCE(?,stage),
      value_est=COALESCE(?,value_est), notes=COALESCE(?,notes), next_followup=?, updated_at=datetime('now') WHERE id=? AND user_id=?`,
      body.name ?? null, body.phone ?? null, body.email ?? null, stage, body.value_est != null ? Math.max(0, Number(body.value_est) || 0) : null,
      body.notes ?? null, /^\d{4}-\d{2}-\d{2}$/.test(body.next_followup || '') ? body.next_followup : null, Number(crmMatch[1]), user.id);
    return json({ ok: true });
  }
  if (crmMatch && method === 'DELETE') {
    if (!user) return json({ error: 'auth_required' }, 401);
    await db.run('DELETE FROM crm_contacts WHERE id=? AND user_id=?', Number(crmMatch[1]), user.id);
    return json({ ok: true });
  }

  // ---- finance (real user-entered data only) ----
  if (path === '/api/finance' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const url = new URL(request.url);
    const month = url.searchParams.get('month');
    const where = month ? 'AND strftime(\'%Y-%m\', entry_date)=?' : '';
    const entries = month
      ? await db.all(`SELECT * FROM finance_entries WHERE user_id=? ${where} ORDER BY entry_date DESC, id DESC LIMIT 200`, user.id, month)
      : await db.all('SELECT * FROM finance_entries WHERE user_id=? ORDER BY entry_date DESC, id DESC LIMIT 200', user.id);
    const totals = await db.get(`SELECT COALESCE(SUM(CASE WHEN kind='revenue' THEN amount END),0) AS revenue, COALESCE(SUM(CASE WHEN kind='expense' THEN amount END),0) AS expenses FROM finance_entries WHERE user_id=?`, user.id);
    const monthly = await db.all(`SELECT strftime('%Y-%m', entry_date) AS month, COALESCE(SUM(CASE WHEN kind='revenue' THEN amount END),0) AS revenue, COALESCE(SUM(CASE WHEN kind='expense' THEN amount END),0) AS expenses FROM finance_entries WHERE user_id=? GROUP BY 1 ORDER BY 1 DESC LIMIT 6`, user.id);
    return json({ entries, totals: { ...totals, net: totals.revenue - totals.expenses }, monthly: monthly.reverse() });
  }
  if (path === '/api/finance' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const body = await readBody();
    const kind = body.kind === 'expense' ? 'expense' : body.kind === 'revenue' ? 'revenue' : null;
    const amount = Number(body.amount);
    if (!kind) return json({ error: 'bad_kind' }, 400);
    if (!(amount > 0) || amount > 1e9) return json({ error: 'bad_amount' }, 400);
    const info = await db.run('INSERT INTO finance_entries (user_id, kind, amount, category, note, entry_date) VALUES (?,?,?,?,?,?)',
      user.id, kind, amount, String(body.category || 'عام').slice(0, 60), String(body.note || '').slice(0, 300), /^\d{4}-\d{2}-\d{2}$/.test(body.entry_date || '') ? body.entry_date : new Date().toISOString().slice(0, 10));
    return json({ ok: true, id: info.lastInsertRowid });
  }
  const finMatch = path.match(/^\/api\/finance\/(\d+)$/);
  if (finMatch && method === 'DELETE') {
    if (!user) return json({ error: 'auth_required' }, 401);
    await db.run('DELETE FROM finance_entries WHERE id=? AND user_id=?', Number(finMatch[1]), user.id);
    return json({ ok: true });
  }

  // ---- document center (P6): proposals / quotations / contracts ----
  if (path === '/api/documents' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    return json({ items: await db.all('SELECT id, kind, title, engine, created_at, updated_at FROM documents WHERE user_id=? ORDER BY updated_at DESC LIMIT 100', user.id) });
  }
  if (path === '/api/documents/generate' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    if (auth.rateLimited(`doc:${user.id}`, 60000, 20)) return json({ error: 'rate_limited' }, 429);
    const body = await readBody();
    const kind = ['proposal', 'quotation', 'contract'].includes(body.kind) ? body.kind : null;
    if (!kind) return json({ error: 'bad_kind' }, 400);
    const plan = await auth.activePlan(db, user.id);
    if (plan.tools_limit >= 0) {
      const used = (await db.get(`SELECT COUNT(*) c FROM ai_usage WHERE user_id=? AND date(created_at)=date('now')`, user.id)).c;
      if (used >= plan.tools_limit) return json({ error: 'limit_reached', plan: plan.code, limit: plan.tools_limit }, 402);
    }
    if (!(await spendCredit(db, user.id, `doc:${kind}`))) return json({ error: 'no_credits' }, 402);
    const lang = (body.lang || user.preferred_lang || 'ar') === 'en' ? 'en' : 'ar';
    const input = typeof body.input === 'object' && body.input ? body.input : {};
    let md = docgen.renderDocument(kind, input, lang);
    let engine = 'local';
    if (await aiw.aiEnabled(db, env)) {
      try {
        const cfg = await aiw.aiConfig(db, env);
        const sys = lang === 'ar' ? 'أنت محرر عقود وعروض أعمال محترف. حسّن الصياغة بالعربية مع الحفاظ على كل الأرقام والحقائق كما هي دون زيادة. أعد المستند كاملًا بصيغة Markdown.' : 'You are a professional business document editor. Improve the wording in English while keeping every number and fact exactly as given. Return the full document in Markdown.';
        const polished = await aiw.chat(cfg, [{ role: 'system', content: sys }, { role: 'user', content: md }], { maxTokens: 2500, plain: false });
        if (polished) { md = polished; engine = 'ai'; }
      } catch (e) { /* keep local document */ }
    }
    const title = docgen.docTitle(kind, input, lang);
    const info = await db.run('INSERT INTO documents (user_id, kind, title, input, content_md, engine) VALUES (?,?,?,?,?,?)',
      user.id, kind, title, JSON.stringify(input).slice(0, 4000), md, engine);
    await db.run('INSERT INTO ai_usage (user_id, action, tool, credits_used) VALUES (?,?,?,1)', user.id, 'doc', kind);
    return json({ ok: true, id: info.lastInsertRowid, title, content_md: md, engine, remaining_credits: await auth.creditBalance(db, user.id) });
  }
  const docMatch = path.match(/^\/api\/documents\/(\d+)$/);
  if (docMatch) {
    if (!user) return json({ error: 'auth_required' }, 401);
    const did = Number(docMatch[1]);
    if (method === 'GET') {
      const d = await db.get('SELECT * FROM documents WHERE id=? AND user_id=?', did, user.id);
      if (!d) return json({ error: 'not_found' }, 404);
      return json({ document: d });
    }
    if (method === 'PUT') {
      const body = await readBody();
      const content = String(body.content_md || '').slice(0, 20000);
      if (!content.trim()) return json({ error: 'content_required' }, 400);
      await db.run(`UPDATE documents SET title=COALESCE(?,title), content_md=?, updated_at=datetime('now') WHERE id=? AND user_id=?`,
        body.title ? String(body.title).slice(0, 200) : null, content, did, user.id);
      return json({ ok: true });
    }
    if (method === 'DELETE') {
      await db.run('DELETE FROM documents WHERE id=? AND user_id=?', did, user.id);
      return json({ ok: true });
    }
  }

  // ---- workspaces (P9) ----
  if (path === '/api/workspaces' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const items = await db.all(`SELECT o.id, o.name, o.created_at, m.role,
      (SELECT COUNT(*) FROM org_members WHERE org_id=o.id) AS member_count,
      (SELECT COUNT(*) FROM business_projects WHERE org_id=o.id) AS project_count
      FROM organizations o JOIN org_members m ON m.org_id=o.id WHERE m.user_id=? ORDER BY o.created_at DESC`, user.id);
    return json({ items });
  }
  if (path === '/api/workspaces' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const body = await readBody();
    const name = String(body.name || '').trim().slice(0, 100);
    if (!name) return json({ error: 'name_required' }, 400);
    const info = await db.run('INSERT INTO organizations (owner_id, name) VALUES (?,?)', user.id, name);
    await db.run("INSERT INTO org_members (org_id, user_id, role) VALUES (?,?,'owner')", info.lastInsertRowid, user.id);
    return json({ ok: true, id: info.lastInsertRowid });
  }
  const wsMatch = path.match(/^\/api\/workspaces\/(\d+)(\/members(\/\d+)?|\/attach)?$/);
  if (wsMatch) {
    if (!user) return json({ error: 'auth_required' }, 401);
    const oid = Number(wsMatch[1]);
    const sub = wsMatch[2] || '';
    const myRoleRow = await db.get('SELECT role FROM org_members WHERE org_id=? AND user_id=?', oid, user.id);
    const myRole = myRoleRow ? myRoleRow.role : null;
    if (!myRole) return json({ error: 'not_found' }, 404);
    if (!sub && method === 'GET') {
      const org = await db.get('SELECT * FROM organizations WHERE id=?', oid);
      const members = await db.all('SELECT m.user_id, m.role, u.name, u.email FROM org_members m JOIN users u ON u.id=m.user_id WHERE m.org_id=?', oid);
      const projects = await db.all('SELECT id, title, idea, status, mode, user_id, updated_at FROM business_projects WHERE org_id=? ORDER BY updated_at DESC', oid);
      const myProjects = await db.all('SELECT id, title FROM business_projects WHERE user_id=? AND org_id IS NULL ORDER BY updated_at DESC', user.id);
      return json({ org, role: myRole, members, projects, my_projects: myProjects });
    }
    if (sub === '/members' && method === 'POST') {
      if (myRole !== 'owner' && myRole !== 'admin') return json({ error: 'forbidden' }, 403);
      const body = await readBody();
      const email = String(body.email || '').trim().toLowerCase();
      const u2 = await db.get("SELECT id, name FROM users WHERE email=? AND status='active'", email);
      if (!u2) return json({ error: 'user_not_found' }, 404);
      const role2 = body.role === 'admin' ? 'admin' : 'member';
      await db.run('INSERT INTO org_members (org_id, user_id, role) VALUES (?,?,?) ON CONFLICT(org_id, user_id) DO NOTHING', oid, u2.id, role2);
      await db.run('INSERT INTO notifications (user_id, kind, title, body) VALUES (?,?,?,?)', u2.id, 'workspace', 'أُضفبت إلى مساحة عمل', `تمت إضافتك إلى مساحة عمل #${oid}`);
      return json({ ok: true, added: u2.name });
    }
    const memberDel = sub.match(/^\/members\/(\d+)$/);
    if (memberDel && method === 'DELETE') {
      if (myRole !== 'owner' && myRole !== 'admin') return json({ error: 'forbidden' }, 403);
      if (Number(memberDel[1]) === user.id && myRole === 'owner') return json({ error: 'cannot_remove_owner' }, 400);
      await db.run('DELETE FROM org_members WHERE org_id=? AND user_id=?', oid, Number(memberDel[1]));
      return json({ ok: true });
    }
    if (sub === '/attach' && method === 'POST') {
      const body = await readBody();
      const info = await db.run('UPDATE business_projects SET org_id=? WHERE id=? AND user_id=?', oid, Number(body.project_id), user.id);
      if (!info.changes) return json({ error: 'project_not_found' }, 404);
      return json({ ok: true });
    }
  }

  // ---- skills economy (P8) ----
  if (path === '/api/skills/profile/me' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    return json({ profile: (await db.get('SELECT * FROM skill_profiles WHERE user_id=?', user.id)) || null });
  }
  if (path === '/api/skills/profile' && method === 'PUT') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const body = await readBody();
    const role = ['entrepreneur', 'freelancer', 'professional', 'investor', 'business_owner', 'team'].includes(body.role_type) ? body.role_type : 'freelancer';
    const avail = ['available', 'busy', 'not_available'].includes(body.availability) ? body.availability : 'available';
    const url2 = String(body.portfolio_url || '').slice(0, 200);
    if (url2 && !/^https?:\/\//i.test(url2)) return json({ error: 'bad_url' }, 400);
    await db.run(`INSERT INTO skill_profiles (user_id, role_type, title, skills, bio, portfolio_url, availability) VALUES (?,?,?,?,?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET role_type=excluded.role_type, title=excluded.title, skills=excluded.skills, bio=excluded.bio,
      portfolio_url=excluded.portfolio_url, availability=excluded.availability, updated_at=datetime('now')`,
      user.id, role, String(body.title || '').slice(0, 120), String(body.skills || '').slice(0, 300), String(body.bio || '').slice(0, 1000), url2, avail);
    return json({ ok: true });
  }
  if (path === '/api/skills/profiles' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const q = String(new URL(request.url).searchParams.get('q') || '').toLowerCase().trim();
    let rows = await db.all(`SELECT p.*, u.name FROM skill_profiles p JOIN users u ON u.id=p.user_id AND u.status='active' ORDER BY p.updated_at DESC LIMIT 100`);
    if (q) rows = rows.filter((r) => (r.skills + ' ' + r.title + ' ' + r.name).toLowerCase().includes(q));
    const rated = await db.all('SELECT profile_user_id, COUNT(*) n, AVG(rating) avg_rating FROM skill_reviews GROUP BY profile_user_id');
    const rmap = Object.fromEntries(rated.map((r) => [r.profile_user_id, { n: r.n, avg: Math.round(r.avg_rating * 10) / 10 }]));
    return json({ items: rows.map((r) => ({ ...r, reviews: rmap[r.user_id] || { n: 0, avg: 0 } })) });
  }
  const skillProfileMatch = path.match(/^\/api\/skills\/profiles\/(\d+)$/);
  if (skillProfileMatch && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const p = await db.get('SELECT p.*, u.name FROM skill_profiles p JOIN users u ON u.id=p.user_id WHERE p.user_id=?', Number(skillProfileMatch[1]));
    if (!p) return json({ error: 'not_found' }, 404);
    const reviews = await db.all('SELECT r.*, u.name AS reviewer_name FROM skill_reviews r JOIN users u ON u.id=r.reviewer_user_id WHERE r.profile_user_id=? ORDER BY r.created_at DESC LIMIT 50', p.user_id);
    return json({ profile: p, reviews });
  }
  if (path === '/api/skills/reviews' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const body = await readBody();
    const pid = Number(body.profile_user_id);
    const rating = Number(body.rating);
    if (!pid || !(rating >= 1 && rating <= 5)) return json({ error: 'bad_input' }, 400);
    if (pid === user.id) return json({ error: 'cannot_review_self' }, 400);
    if (!(await db.get('SELECT user_id FROM skill_profiles WHERE user_id=?', pid))) return json({ error: 'not_found' }, 404);
    await db.run(`INSERT INTO skill_reviews (profile_user_id, reviewer_user_id, rating, body) VALUES (?,?,?,?)
      ON CONFLICT(profile_user_id, reviewer_user_id) DO UPDATE SET rating=excluded.rating, body=excluded.body, created_at=datetime('now')`,
      pid, user.id, rating, String(body.body || '').slice(0, 500));
    return json({ ok: true });
  }
  if (path === '/api/skills/opportunities' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    return json({ items: await db.all(`SELECT o.*, u.name AS owner_name FROM opportunities o JOIN users u ON u.id=o.user_id WHERE o.status='open' ORDER BY o.created_at DESC LIMIT 100`) });
  }
  if (path === '/api/skills/opportunities' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const body = await readBody();
    const title = String(body.title || '').trim().slice(0, 150);
    if (!title) return json({ error: 'title_required' }, 400);
    const kind = ['project', 'freelance', 'cofounder', 'investment', 'hiring'].includes(body.kind) ? body.kind : 'project';
    const info = await db.run('INSERT INTO opportunities (user_id, kind, title, description, skills_needed, budget_text) VALUES (?,?,?,?,?,?)',
      user.id, kind, title, String(body.description || '').slice(0, 1000), String(body.skills_needed || '').slice(0, 300), String(body.budget_text || '').slice(0, 100));
    return json({ ok: true, id: info.lastInsertRowid });
  }
  const oppMatch = path.match(/^\/api\/skills\/opportunities\/(\d+)(\/matches)?$/);
  if (oppMatch && !oppMatch[2] && method === 'PUT') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const body = await readBody();
    const st = body.status === 'closed' ? 'closed' : 'open';
    await db.run(`UPDATE opportunities SET status=?, updated_at=datetime('now') WHERE id=? AND user_id=?`, st, Number(oppMatch[1]), user.id);
    return json({ ok: true });
  }
  if (oppMatch && !oppMatch[2] && method === 'DELETE') {
    if (!user) return json({ error: 'auth_required' }, 401);
    await db.run('DELETE FROM opportunities WHERE id=? AND user_id=?', Number(oppMatch[1]), user.id);
    return json({ ok: true });
  }
  if (oppMatch && oppMatch[2] && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const opp = await db.get('SELECT * FROM opportunities WHERE id=?', Number(oppMatch[1]));
    if (!opp) return json({ error: 'not_found' }, 404);
    const profiles = await db.all(`SELECT p.*, u.name FROM skill_profiles p JOIN users u ON u.id=p.user_id AND u.status='active' AND p.availability='available'`);
    return json({ matches: skillsLib.rankProfiles(opp, profiles).slice(0, 20), method: 'skill_overlap' });
  }
  if (path === '/api/skills/profile/matches' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const p = await db.get('SELECT * FROM skill_profiles WHERE user_id=?', user.id);
    if (!p) return json({ error: 'no_profile' }, 404);
    const opps = await db.all(`SELECT o.*, u.name AS owner_name FROM opportunities o JOIN users u ON u.id=o.user_id WHERE o.status='open'`);
    return json({ matches: skillsLib.rankOpportunities(p, opps).slice(0, 20), method: 'skill_overlap' });
  }

  // ---- projects ----
  if (path === '/api/projects' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    return json({ projects: await db.all('SELECT id,title,idea,mode,status,country,city,industry,currency,created_at,updated_at FROM business_projects WHERE user_id=? ORDER BY updated_at DESC', user.id) });
  }
  if (path === '/api/projects' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const plan = await auth.activePlan(db, user.id);
    if (plan.projects_limit >= 0) {
      const c = (await db.get(`SELECT COUNT(*) c FROM business_projects WHERE user_id=? AND status!='archived'`, user.id)).c;
      if (c >= plan.projects_limit) return json({ error: 'project_limit', plan: plan.code, limit: plan.projects_limit }, 402);
    }
    const { title, idea, mode, country, city, industry, currency, target_market, content } = await readBody();
    if (!title) return json({ error: 'title_required' }, 400);
    const info = await db.run('INSERT INTO business_projects (user_id,title,idea,mode,country,city,industry,currency,target_market,content) VALUES (?,?,?,?,?,?,?,?,?,?)',
      user.id, String(title).slice(0, 200), idea || '', mode || 'quick', country || null, city || null, industry || null, currency || null, target_market || null, asJsonObject(content));
    return json({ ok: true, id: info.lastInsertRowid });
  }
  const projMatch = path.match(/^\/api\/projects\/(\d+)$/);
  if (projMatch) {
    if (!user) return json({ error: 'auth_required' }, 401);
    const pid = Number(projMatch[1]);
    if (method === 'GET') {
      const p = await db.get('SELECT * FROM business_projects WHERE id=? AND user_id=?', pid, user.id);
      if (!p) return json({ error: 'not_found' }, 404);
      p.content = parseJson(p.content, {});
      if (typeof p.content === 'string') p.content = parseJson(p.content, {});
      return json({ project: p });
    }
    if (method === 'PUT') {
      const p = await db.get('SELECT id FROM business_projects WHERE id=? AND user_id=?', pid, user.id);
      if (!p) return json({ error: 'not_found' }, 404);
      const { title, idea, status, content, country, city, industry, currency, target_market } = await readBody();
      await db.run(`UPDATE business_projects SET title=COALESCE(?,title), idea=COALESCE(?,idea), status=COALESCE(?,status),
        country=COALESCE(?,country), city=COALESCE(?,city), industry=COALESCE(?,industry), currency=COALESCE(?,currency),
        target_market=COALESCE(?,target_market), content=COALESCE(?,content), updated_at=datetime('now') WHERE id=?`,
        title ?? null, idea ?? null, ['draft', 'active', 'archived'].includes(status) ? status : null, country ?? null, city ?? null, industry ?? null, currency ?? null, target_market ?? null, content ? asJsonObject(content) : null, p.id);
      return json({ ok: true });
    }
    if (method === 'DELETE') {
      const info = await db.run('DELETE FROM business_projects WHERE id=? AND user_id=?', pid, user.id);
      return json({ ok: info.changes > 0 });
    }
  }

  // ---- saved tools ----
  if (path === '/api/saved-tools' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const { tool_code, title, input, output } = await readBody();
    if (!tool_code) return json({ error: 'tool_code_required' }, 400);
    const info = await db.run('INSERT INTO saved_tools (user_id, tool_code, title, input, output) VALUES (?,?,?,?,?)',
      user.id, tool_code, title || tool_code, JSON.stringify(input || {}), JSON.stringify(output || {}));
    return json({ ok: true, id: info.lastInsertRowid });
  }
  if (path === '/api/saved-tools' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    return json({ items: await db.all('SELECT id,tool_code,title,created_at FROM saved_tools WHERE user_id=? ORDER BY created_at DESC LIMIT 100', user.id) });
  }

  // ---- tasks ----
  if (path === '/api/tasks' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    return json({ tasks: await db.all('SELECT * FROM tasks WHERE user_id=? ORDER BY done, due_date', user.id) });
  }
  if (path === '/api/tasks' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const { title, project_id, due_date } = await readBody();
    if (!title) return json({ error: 'title_required' }, 400);
    const info = await db.run('INSERT INTO tasks (user_id, project_id, title, due_date) VALUES (?,?,?,?)', user.id, project_id || null, String(title).slice(0, 200), due_date || null);
    return json({ ok: true, id: info.lastInsertRowid });
  }
  const taskMatch = path.match(/^\/api\/tasks\/(\d+)$/);
  if (taskMatch && method === 'PUT') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const body = await readBody();
    await db.run('UPDATE tasks SET done=?, title=COALESCE(?,title) WHERE id=? AND user_id=?', body.done ? 1 : 0, body.title ?? null, Number(taskMatch[1]), user.id);
    return json({ ok: true });
  }

  // ---- goals (EDARA Workspace) ----
  if (path === '/api/goals' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    await ensureGoalsTable(db);
    return json({ goals: await db.all('SELECT id, title, progress, due_date, created_at FROM goals WHERE user_id=? ORDER BY progress >= 100, id DESC LIMIT 100', user.id) });
  }
  if (path === '/api/goals' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    await ensureGoalsTable(db);
    const { title, due_date } = await readBody();
    const tt = String(title || '').trim().slice(0, 200);
    if (!tt) return json({ error: 'title_required' }, 400);
    const cnt = await db.get('SELECT COUNT(*) c FROM goals WHERE user_id=?', user.id);
    if (cnt && cnt.c >= 100) return json({ error: 'too_many_goals' }, 429);
    const dd = /^\d{4}-\d{2}-\d{2}$/.test(String(due_date || '')) ? String(due_date) : null;
    const info = await db.run('INSERT INTO goals (user_id, title, due_date) VALUES (?,?,?)', user.id, tt, dd);
    return json({ ok: true, id: info.lastInsertRowid });
  }
  const goalMatch = path.match(/^\/api\/goals\/(\d+)$/);
  if (goalMatch && method === 'PUT') {
    if (!user) return json({ error: 'auth_required' }, 401);
    await ensureGoalsTable(db);
    const body = await readBody();
    const pr = Math.max(0, Math.min(100, Math.round(Number(body.progress))));
    if (!Number.isFinite(pr)) return json({ error: 'bad_progress' }, 400);
    await db.run('UPDATE goals SET progress=? WHERE id=? AND user_id=?', pr, Number(goalMatch[1]), user.id);
    return json({ ok: true, progress: pr });
  }
  if (goalMatch && method === 'DELETE') {
    if (!user) return json({ error: 'auth_required' }, 401);
    await ensureGoalsTable(db);
    await db.run('DELETE FROM goals WHERE id=? AND user_id=?', Number(goalMatch[1]), user.id);
    return json({ ok: true });
  }

  // ---- notifications ----
  if (path === '/api/notifications' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    return json({ items: await db.all('SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50', user.id), email_enabled: Boolean(await auth.getSetting(db, 'smtp_host', '')) });
  }
  if (path === '/api/notifications/read' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    await db.run('UPDATE notifications SET read=1 WHERE user_id=?', user.id);
    return json({ ok: true });
  }

  // ---- support ----
  if (path === '/api/support/tickets' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    return json({ tickets: await db.all('SELECT * FROM support_tickets WHERE user_id=? ORDER BY updated_at DESC', user.id) });
  }
  if (path === '/api/support/tickets' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const { subject, body } = await readBody();
    if (!subject || !body) return json({ error: 'subject_and_body_required' }, 400);
    const info = await db.run('INSERT INTO support_tickets (user_id, subject) VALUES (?,?)', user.id, String(subject).slice(0, 200));
    await db.run('INSERT INTO ticket_messages (ticket_id, sender_id, body) VALUES (?,?,?)', info.lastInsertRowid, user.id, body);
    return json({ ok: true, id: info.lastInsertRowid });
  }
  const ticketMsgMatch = path.match(/^\/api\/support\/tickets\/(\d+)\/messages$/);
  if (ticketMsgMatch && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const t = await db.get('SELECT * FROM support_tickets WHERE id=?', ticketMsgMatch[1]);
    if (!t || (t.user_id !== user.id && user.role !== 'admin')) return json({ error: 'not_found' }, 404);
    const messages = await db.all('SELECT m.id, m.body, m.created_at, u.name AS sender_name, u.role AS sender_role FROM ticket_messages m LEFT JOIN users u ON u.id=m.sender_id WHERE m.ticket_id=? ORDER BY m.created_at', t.id);
    return json({ ticket: t, messages });
  }
  if (ticketMsgMatch && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    const t = await db.get('SELECT id FROM support_tickets WHERE id=? AND user_id=?', Number(ticketMsgMatch[1]), user.id);
    if (!t) return json({ error: 'not_found' }, 404);
    const body = await readBody();
    await db.run('INSERT INTO ticket_messages (ticket_id, sender_id, body) VALUES (?,?,?)', t.id, user.id, String(body.body || '').slice(0, 4000));
    await db.run(`UPDATE support_tickets SET status='open', updated_at=datetime('now') WHERE id=?`, t.id);
    return json({ ok: true });
  }
  if (path === '/api/kb' && method === 'GET') {
    return json({ articles: await db.all('SELECT slug,title_ar,title_en,body_ar,body_en FROM kb_articles WHERE published=1 ORDER BY id') });
  }

  // ---- billing ----
  if (path === '/api/billing/plans' && method === 'GET') {
    await simplifyPlans(db);
    return json({ plans: await db.all('SELECT code,name_ar,name_en,price_monthly,price_annual,generations_limit,tools_limit,projects_limit,credits_monthly,features FROM plans WHERE active=1 ORDER BY sort_order') });
  }
  if (path === '/api/billing/instructions' && method === 'GET') {
    return json({
      instructions: await auth.getSetting(db, 'manual_payment_instructions', ''),
      vodafone: await auth.getSetting(db, 'pay_vodafone_instructions', '') || 'Vodafone Cash number: [OWNER: ADD YOUR NUMBER IN ADMIN > SETTINGS > pay_vodafone_instructions]',
      instapay: await auth.getSetting(db, 'pay_instapay_instructions', '') || 'InstaPay address: [OWNER: ADD YOUR INSTAPAY ADDRESS IN ADMIN > SETTINGS > pay_instapay_instructions]' });
  }
  if (path === '/api/billing/subscribe' && method === 'POST') {
    await simplifyPlans(db);
    if (!user) return json({ error: 'auth_required' }, 401);
    const { plan_code, period, method: payMethod, reference } = await readBody();
    const plan = await db.get('SELECT * FROM plans WHERE code=? AND active=1', String(plan_code || ''));
    if (!plan) return json({ error: 'unknown_plan' }, 404);
    if (plan.code === 'free') return json({ error: 'free_is_default' }, 400);
    const pend = await db.get(`SELECT COUNT(*) c FROM payments WHERE user_id=? AND status='pending'`, user.id);
    if (pend && pend.c >= 3) return json({ error: 'too_many_pending' }, 429);
    try { await db.run('ALTER TABLE payments ADD COLUMN period TEXT'); } catch (e) {}
    const amount = period === 'annual' ? plan.price_annual : plan.price_monthly;
    const info = await db.run('INSERT INTO payments (user_id, plan_id, amount, currency, method, status, reference, period) VALUES (?,?,?,?,?,?,?,?)',
      user.id, plan.id, amount, 'EGP', ['manual', 'provider'].includes(payMethod) ? payMethod : 'manual', 'pending', String(reference || '').slice(0, 200), period === 'annual' ? 'annual' : 'monthly');
    await auth.audit(db, user.id, 'payment_request', 'payment', info.lastInsertRowid, `${plan.code}/${period || 'monthly'}/${amount}`, ip);
    await notifyOwner(db, `${user.email} requested ${plan.name_en} (${amount} EGP). Ref: ${String(reference || '-').slice(0, 60)}. Review it in Admin > Payments.`);
    return json({ ok: true, payment_id: info.lastInsertRowid, status: 'pending',
      instructions: await auth.getSetting(db, 'manual_payment_instructions', '') || DEFAULT_PAY_INSTR });
  }
  if (path === '/api/billing/payments' && method === 'GET') {
    if (!user) return json({ error: 'auth_required' }, 401);
    return json({ payments: await db.all('SELECT p.id,p.amount,p.currency,p.method,p.status,p.reference,p.created_at,pl.name_en plan_name_en,pl.name_ar plan_name_ar FROM payments p LEFT JOIN plans pl ON pl.id=p.plan_id WHERE p.user_id=? ORDER BY p.created_at DESC', user.id) });
  }
  const webhookMatch = path.match(/^\/api\/billing\/webhook\/([a-z0-9-]+)$/);
  if (webhookMatch && method === 'POST') {
    const provider = webhookMatch[1];
    const secret = await auth.getSetting(db, `webhook_secret_${provider}`, '');
    if (!secret) return json({ error: 'provider_not_configured', provider }, 501);
    const sig = request.headers.get('x-webhook-secret') || '';
    if (sig !== secret) return json({ error: 'bad_signature' }, 401);
    const { payment_id, status } = await readBody();
    if (!payment_id || !['paid', 'failed', 'refunded'].includes(status)) return json({ error: 'bad_payload' }, 400);
    await activatePayment(db, Number(payment_id), status, null);
    return json({ ok: true });
  }

  // ---- Business Copilot (EDARA 2.0): idea -> 12-section study backed by a computed financial model ----
  if (path.startsWith('/api/copilot')) {
    await ensureCopilotTables(db);
    const loadStudy = async (id, ownerId) => {
      const row = await db.get('SELECT * FROM copilot_studies WHERE id=? AND user_id=?', id, ownerId);
      if (!row) return null;
      row.inputs = parseJson(row.inputs, {});
      row.model = parseJson(row.model, {});
      row.sections = parseJson(row.sections, []);
      if (typeof row.inputs === 'string') row.inputs = parseJson(row.inputs, {});
      if (typeof row.model === 'string') row.model = parseJson(row.model, {});
      if (typeof row.sections === 'string') row.sections = parseJson(row.sections, []);
      return row;
    };
    const isEntitled = async (u, studyId) => {
      if (u.role === 'admin') return true;
      const plan = await auth.activePlan(db, u.id);
      const feats = parseJson(plan && plan.features, []);
      if (Array.isArray(feats) && feats.indexOf('export') !== -1) return true;
      const un = await db.get(`SELECT id FROM report_unlocks WHERE user_id=? AND study_id=? AND status='active'`, u.id, studyId);
      return !!un;
    };
    const reportPrice = async () => Number(await auth.getSetting(db, 'report_price_egp', '149')) || 149;
    // Cached provider reachability. ok=true is remembered for 5 minutes; failures are re-probed
    // on every call so the banner clears as soon as the provider is back.
    const aiHealth = async (maxAgeMs = 300000) => {
      if (!(await aiw.aiEnabled(db, env))) return { enabled: false, ok: false, error: 'not_configured' };
      try {
        const prev = parseJson(await auth.getSetting(db, 'ai_health', ''), null);
        if (prev && prev.ok && Date.now() - Number(prev.at || 0) < maxAgeMs) return { enabled: true, ok: true, model: prev.model || '', cached: true, checked_at: Number(prev.at) };
      } catch (e) {}
      let r;
      try { r = await aiw.health(db, env); } catch (e) { r = { ok: false, error: String(e.message || e).slice(0, 160) }; }
      try { await auth.setSetting(db, 'ai_health', JSON.stringify({ at: Date.now(), ok: !!r.ok, model: r.model || '', error: r.error || '' })); } catch (e) {}
      return { enabled: true, ok: !!r.ok, model: r.model || '', error: r.error || '', checked_at: Date.now() };
    };

    // Runs the qualitative pass and returns { map, error }. The provider's plain-text
    // post-processing strips '#' headings, so this call keeps them (plain:false) or every
    // section collapses into the first one. Below 6 parsed sections the result is not a real
    // AI study: retry once with a blunt instruction, then let the caller fall back honestly.
    const runAiSections = async (input, model, lang) => {
      const cfg = await aiw.aiConfig(db, env);
      const once = async (extra) => {
        const msgs = copilot.aiPrompt(input, model, lang);
        if (extra) msgs[1] = { role: 'user', content: msgs[1].content + extra };
        const text = await aiw.chat(cfg, msgs, { maxTokens: 2600, plain: false });
        return copilot.parseAiSections(text || '');
      };
      let map = {};
      try { map = await once(''); } catch (e) { return { map: {}, error: String(e.message || e).slice(0, 180) }; }
      if (Object.keys(map).length < 6) {
        try {
          const again = await once('\n\nCRITICAL: output ALL 8 sections. Each section starts on its own line with "### " then the key exactly as listed above, then 3-6 bullets. Never merge two sections.');
          if (Object.keys(again).length > Object.keys(map).length) map = again;
        } catch (e) {}
      }
      // a section the model skipped would otherwise show as the free framework text inside an AI study
      const missing = copilot.QUAL_KEYS.filter((k) => !map[k]);
      if (Object.keys(map).length >= 6 && missing.length && missing.length <= 4) {
        try {
          const msgs = copilot.aiPrompt(input, model, lang);
          msgs[1] = { role: 'user', content: msgs[1].content + '\n\n' + (lang === 'en'
            ? 'Write ONLY these missing sections, each on its own line as "### key": ' + missing.join(', ')
            : 'اكتب فقط هذه الأقسام الناقصة، كل قسم في سطر يبدأ بـ"### key": ' + missing.join(', ')) };
          const text = await aiw.chat(cfg, msgs, { maxTokens: 1400, plain: false });
          const extra = copilot.parseAiSections(text || '');
          for (const k of missing) if (extra[k]) map[k] = extra[k];
        } catch (e) {}
      }
      return { map, error: Object.keys(map).length ? '' : 'ai_no_sections' };
    };

    if (path === '/api/copilot/health' && method === 'GET') {
      const force = url.searchParams.get('force') === '1';
      if (force && auth.rateLimited(`aih:${ip}`, 60000, 10)) return json({ error: 'rate_limited' }, 429);
      const h = await aiHealth(force ? 0 : 300000);
      return json({ ai_enabled: h.enabled, ok: h.ok, model: h.model || '', error: h.ok ? '' : (h.error || ''), checked_at: h.checked_at || null });
    }

    if (path === '/api/copilot/study' && method === 'POST') {
      if (!user) return json({ error: 'auth_required' }, 401);
      if (auth.rateLimited(`cp:${user.id}`, 60000, 6)) return json({ error: 'rate_limited' }, 429);
      const plan = await auth.activePlan(db, user.id);
      const body = await readBody();
      const lang = (body.lang || user.preferred_lang || 'ar') === 'en' ? 'en' : 'ar';
      const input = copilot.normalizeInput(body.input || {});
      if (!input.idea) return json({ error: 'idea_required' }, 400);
      if (plan.generations_limit >= 0) {
        const used = (await db.get(`SELECT COUNT(*) c FROM ai_usage WHERE user_id=? AND action='copilot' AND date(created_at)=date('now')`, user.id)).c;
        if (used >= plan.generations_limit) return json({ error: 'limit_reached', plan: plan.code, limit: plan.generations_limit }, 402);
      }
      const model = copilot.computeModel(input);
      // Health check first: if the provider is down we never take a credit and never pass the
      // framework version off as the AI report.
      const health = body.ai === false ? { enabled: false, ok: false, error: 'disabled' } : await aiHealth();
      let aiMap = {}, engine = 'framework', aiError = '', charged = false;
      if (health.ok) {
        if (!(await spendCredit(db, user.id, 'copilot'))) return json({ error: 'no_credits' }, 402);
        charged = true;
        const run = await runAiSections(input, model, lang);
        aiMap = run.map;
        aiError = run.error;
        // an AI study means the written sections actually arrived, not one section and seven templates
        if (Object.keys(aiMap).length >= 6) engine = 'ai';
        if (engine !== 'ai') {
          // provider failed mid-request: give the credit back, the study stays a free framework copy
          await auth.addCredits(db, user.id, 1, 'refund:copilot_framework');
          charged = false;
        }
      } else {
        aiError = health.error || 'provider_unavailable';
      }
      const sections = copilot.buildSections(input, model, lang, aiMap);
      const title = (lang === 'ar' ? 'دراسة: ' : 'Study: ') + input.idea.slice(0, 90);
      const info = await db.run('INSERT INTO copilot_studies (user_id,title,idea,currency,city,lang,inputs,model,sections,engine,ai_error) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
        user.id, title, input.idea, input.currency, input.city, lang, JSON.stringify(input), JSON.stringify(model), JSON.stringify(sections), engine, aiError || null);
      if (engine === 'ai') await db.run(`INSERT INTO ai_usage (user_id, action, tool, credits_used) VALUES (?,?,?,1)`, user.id, 'copilot', 'copilot');
      const study = await loadStudy(info.lastInsertRowid, user.id);
      return json({ ok: true, study, engine, charged, ai_available: health.ok, remaining_credits: await auth.creditBalance(db, user.id) });
    }

    const regenMatch = path.match(/^\/api\/copilot\/study\/(\d+)\/regenerate$/);
    if (regenMatch && method === 'POST') {
      if (!user) return json({ error: 'auth_required' }, 401);
      const study = await loadStudy(Number(regenMatch[1]), user.id);
      if (!study) return json({ error: 'not_found' }, 404);
      if (study.engine === 'ai') return json({ ok: true, already: true, study });
      if (auth.rateLimited(`cprg:${study.id}`, 3600000, 3)) return json({ error: 'rate_limited' }, 429);
      const health = await aiHealth();
      if (!health.ok) return json({ error: 'provider_unavailable', detail: health.error || '' }, 503);
      const lang = study.lang === 'en' ? 'en' : 'ar';
      const input = copilot.normalizeInput(study.inputs || {});
      const model = copilot.computeModel(input);
      const run = await runAiSections(input, model, lang);
      const aiMap = run.map;
      if (Object.keys(aiMap).length < 6) return json({ error: 'provider_unavailable', detail: run.error || 'incomplete', parsed: Object.keys(aiMap).length }, 503);
      const sections = copilot.buildSections(input, model, lang, aiMap);
      // free re-generation: the framework copy was delivered without taking a credit
      await db.run(`UPDATE copilot_studies SET sections=?, engine='ai', ai_error=NULL, updated_at=datetime('now') WHERE id=? AND user_id=?`,
        JSON.stringify(sections), study.id, user.id);
      await db.run(`INSERT INTO ai_usage (user_id, action, tool, credits_used) VALUES (?,?,?,0)`, user.id, 'copilot_regen', 'copilot');
      const fresh = await loadStudy(study.id, user.id);
      return json({ ok: true, study: fresh, engine: 'ai', remaining_credits: await auth.creditBalance(db, user.id) });
    }

    if (path === '/api/copilot/studies' && method === 'GET') {
      if (!user) return json({ error: 'auth_required' }, 401);
      const rows = await db.all('SELECT id,title,idea,currency,engine,lang,model,created_at,updated_at,status FROM copilot_studies WHERE user_id=? AND status!=\'archived\' ORDER BY updated_at DESC LIMIT 60', user.id);
      const studies = rows.map((r) => {
        const m = parseJson(r.model, {});
        return { id: r.id, title: r.title, currency: r.currency, engine: r.engine, lang: r.lang, created_at: r.created_at, updated_at: r.updated_at,
          year1_revenue: m.year1 ? m.year1.revenue : null, year1_net: m.year1 ? m.year1.net : null,
          breakeven_units: m.breakeven ? m.breakeven.units : null };
      });
      return json({ studies });
    }

    const stMatch = path.match(/^\/api\/copilot\/study\/(\d+)$/);
    if (stMatch) {
      if (!user) return json({ error: 'auth_required' }, 401);
      const study = await loadStudy(Number(stMatch[1]), user.id);
      if (!study) return json({ error: 'not_found' }, 404);
      if (method === 'GET') return json({ study });
      if (method === 'PUT') {
        const body = await readBody();
        const title = body.title ? String(body.title).slice(0, 200) : study.title;
        const sections = Array.isArray(body.sections) ? body.sections.slice(0, 40) : study.sections;
        let inputs = study.inputs, model = study.model;
        if (body.inputs) {
          inputs = copilot.normalizeInput({ ...study.inputs, ...body.inputs });
          model = copilot.computeModel(inputs);
        }
        await db.run('UPDATE copilot_studies SET title=?, sections=?, inputs=?, model=?, currency=?, updated_at=datetime(\'now\') WHERE id=? AND user_id=?',
          title, JSON.stringify(sections), JSON.stringify(inputs), JSON.stringify(model), inputs.currency, study.id, user.id);
        return json({ ok: true, study: await loadStudy(study.id, user.id) });
      }
      if (method === 'DELETE') {
        await db.run(`UPDATE copilot_studies SET status='archived', updated_at=datetime('now') WHERE id=? AND user_id=?`, study.id, user.id);
        return json({ ok: true });
      }
    }

    const recalcMatch = path.match(/^\/api\/copilot\/study\/(\d+)\/recalc$/);
    if (recalcMatch && method === 'POST') {
      if (!user) return json({ error: 'auth_required' }, 401);
      if (auth.rateLimited(`cpr:${user.id}`, 60000, 40)) return json({ error: 'rate_limited' }, 429);
      const study = await loadStudy(Number(recalcMatch[1]), user.id);
      if (!study) return json({ error: 'not_found' }, 404);
      const body = await readBody();
      const inputs = copilot.normalizeInput({ ...study.inputs, ...(body.inputs || {}) });
      const model = copilot.computeModel(inputs);
      const lang = study.lang === 'en' ? 'en' : 'ar';
      const keep = {};
      for (const s of study.sections) if (s && (s.source === 'ai' || s.source === 'template') && s.text) keep[s.key] = { text: s.text, source: s.source };
      const sections = copilot.buildSections(inputs, model, lang, keep);
      await db.run('UPDATE copilot_studies SET inputs=?, model=?, sections=?, currency=?, updated_at=datetime(\'now\') WHERE id=? AND user_id=?',
        JSON.stringify(inputs), JSON.stringify(model), JSON.stringify(sections), inputs.currency, study.id, user.id);
      return json({ ok: true, inputs, model, sections });
    }

    const toProjMatch = path.match(/^\/api\/copilot\/study\/(\d+)\/to-project$/);
    if (toProjMatch && method === 'POST') {
      if (!user) return json({ error: 'auth_required' }, 401);
      const study = await loadStudy(Number(toProjMatch[1]), user.id);
      if (!study) return json({ error: 'not_found' }, 404);
      const plan = await auth.activePlan(db, user.id);
      if (plan.projects_limit >= 0) {
        const c = (await db.get(`SELECT COUNT(*) c FROM business_projects WHERE user_id=? AND status!='archived'`, user.id)).c;
        if (c >= plan.projects_limit) return json({ error: 'project_limit', plan: plan.code, limit: plan.projects_limit }, 402);
      }
      const linked = await db.get(`SELECT id FROM business_projects WHERE user_id=? AND content LIKE ?`, user.id, '%"copilot_study_id":' + study.id + '%');
      if (linked) return json({ ok: true, id: linked.id, already: true });
      const info = await db.run('INSERT INTO business_projects (user_id,title,idea,mode,currency,city,content) VALUES (?,?,?,?,?,?,?)',
        user.id, String(study.title || '').slice(0, 200), study.idea || '', 'copilot', study.currency || 'EGP', study.city || null,
        asJsonObject({ copilot_study_id: study.id, engine: study.engine, sections: study.sections, model: study.model, inputs: study.inputs }));
      return json({ ok: true, id: info.lastInsertRowid });
    }

    if (path === '/api/copilot/compare' && method === 'GET') {
      if (!user) return json({ error: 'auth_required' }, 401);
      const ids = String(url.searchParams.get('ids') || '').split(',').map((x) => Number(x)).filter(Boolean).slice(0, 4);
      if (ids.length < 2) return json({ error: 'need_two_ids' }, 400);
      const out = [];
      for (const id of ids) {
        const s = await loadStudy(id, user.id);
        if (!s) continue;
        out.push({ id: s.id, title: s.title, currency: s.currency, inputs: s.inputs, model: s.model });
      }
      return json({ studies: out });
    }

    const reportMatch = path.match(/^\/api\/copilot\/report\/(\d+)$/);
    if (reportMatch && method === 'GET') {
      if (!user) return json({ error: 'auth_required' }, 401);
      const study = await loadStudy(Number(reportMatch[1]), user.id);
      if (!study) return json({ error: 'not_found' }, 404);
      const entitled = await isEntitled(user, study.id);
      const price = await reportPrice();
      if (!entitled) {
        // the server only sends what the free preview contains; the rest never leaves the database
        return json({ entitled: false, one_off: { amount: price, currency: 'EGP' }, framework: study.engine !== 'ai', can_regenerate: false,
          study: { id: study.id, title: study.title, idea: study.idea, currency: study.currency, engine: study.engine, created_at: study.created_at,
            inputs: study.inputs, model: { currency: study.model.currency, year1: study.model.year1, breakeven: study.model.breakeven, startupTotal: study.model.startupTotal, fixedTotal: study.model.fixedTotal, marginPct: study.model.marginPct, warnings: study.model.warnings },
            sections: (study.sections || []).slice(0, 2) } });
      }
      return json({ entitled: true, one_off: { amount: price, currency: 'EGP' },
        framework: study.engine !== 'ai', can_regenerate: study.engine !== 'ai', study });
    }

    const unlockMatch = path.match(/^\/api\/copilot\/report\/(\d+)\/unlock$/);
    if (unlockMatch && method === 'POST') {
      if (!user) return json({ error: 'auth_required' }, 401);
      const study = await loadStudy(Number(unlockMatch[1]), user.id);
      if (!study) return json({ error: 'not_found' }, 404);
      if (await isEntitled(user, study.id)) return json({ ok: true, already: true, status: 'active' });
      const pend = await db.get(`SELECT COUNT(*) c FROM payments WHERE user_id=? AND status='pending'`, user.id);
      if (pend && pend.c >= 3) return json({ error: 'too_many_pending' }, 429);
      const price = await reportPrice();
      const info = await db.run('INSERT INTO payments (user_id, plan_id, amount, currency, method, status, reference, period, kind) VALUES (?,?,?,?,?,?,?,?,?)',
        user.id, null, price, 'EGP', 'manual', 'pending', 'report:' + study.id, 'one_off', 'report');
      await auth.audit(db, user.id, 'report_purchase_request', 'payment', info.lastInsertRowid, 'report:' + study.id + '/' + price, ip);
      await notifyOwner(db, `${user.email} requested a one-off report (${price} EGP) for study #${study.id}. Review it in Admin > Payments.`);
      return json({ ok: true, payment_id: info.lastInsertRowid, status: 'pending', amount: price, currency: 'EGP',
        instructions: await auth.getSetting(db, 'manual_payment_instructions', '') || DEFAULT_PAY_INSTR });
    }
  }

  // ---- admin ----
  if (path.startsWith('/api/admin/')) {
    if (!user || user.role !== 'admin') return json({ error: 'admin_required' }, 403);
    if (path === '/api/admin/stats' && method === 'GET') {
      return json({
        users: (await db.get('SELECT COUNT(*) c FROM users')).c,
        projects: (await db.get('SELECT COUNT(*) c FROM business_projects')).c,
        generations_today: (await db.get(`SELECT COUNT(*) c FROM ai_usage WHERE date(created_at)=date('now')`)).c,
        pending_payments: (await db.get(`SELECT COUNT(*) c FROM payments WHERE status='pending'`)).c,
        open_tickets: (await db.get(`SELECT COUNT(*) c FROM support_tickets WHERE status='open'`)).c,
      });
    }
    if (path === '/api/admin/users' && method === 'GET') {
      return json({ users: await db.all('SELECT id,email,name,role,status,preferred_lang,created_at FROM users ORDER BY created_at DESC LIMIT 500') });
    }
    const adminUserMatch = path.match(/^\/api\/admin\/users\/(\d+)$/);
    if (adminUserMatch && method === 'PUT') {
      const { role, status } = await readBody();
      await db.run('UPDATE users SET role=COALESCE(?,role), status=COALESCE(?,status) WHERE id=?',
        ['user', 'admin'].includes(role) ? role : null, ['active', 'suspended'].includes(status) ? status : null, Number(adminUserMatch[1]));
      await auth.audit(db, user.id, 'admin_update_user', 'user', adminUserMatch[1], JSON.stringify({ role, status }), ip);
      return json({ ok: true });
    }
    const actUserMatch = path.match(/^\/api\/admin\/users\/(\d+)\/activate$/);
    if (actUserMatch && method === 'POST') {
      const { plan_code } = await readBody();
      const plan = await db.get('SELECT id, code FROM plans WHERE code=? AND active=1', String(plan_code || ''));
      const target = await db.get('SELECT id, email FROM users WHERE id=?', Number(actUserMatch[1]));
      if (!plan || !target) return json({ error: 'not_found' }, 404);
      await grantPlan(db, target.id, plan.id);
      await auth.audit(db, user.id, 'admin_activate_plan', 'user', String(target.id), plan.code, ip);
      return json({ ok: true });
    }
    if (path === '/api/admin/reset-requests' && method === 'GET') {
      await ensureResetTable(db);
      return json({ items: await db.all(`SELECT id, user_id, email, requested_at, expires_at, CASE WHEN token_hash IS NULL THEN 'waiting' ELSE 'link_created' END state FROM password_resets WHERE used_at IS NULL AND requested_at > datetime('now','-7 days') ORDER BY id DESC LIMIT 20`) });
    }
    const rlMatch = path.match(/^\/api\/admin\/reset-requests\/(\d+)\/link$/);
    if (rlMatch && method === 'POST') {
      await ensureResetTable(db);
      const row = await db.get('SELECT * FROM password_resets WHERE id=? AND used_at IS NULL', Number(rlMatch[1]));
      if (!row) return json({ error: 'not_found' }, 404);
      const token = randomToken();
      await db.run(`UPDATE password_resets SET token_hash=?, expires_at=datetime('now','+1 hour') WHERE id=?`, await sha256hex(token), row.id);
      await auth.audit(db, user.id, 'admin_reset_link', 'user', String(row.user_id), '', ip);
      return json({ ok: true, email: row.email, path: '/#/reset/' + token, expires_in_minutes: 60 });
    }
    if (path === '/api/admin/payments' && method === 'GET') {
      return json({ payments: await db.all('SELECT p.*, u.email, u.name user_name, pl.code plan_code, pl.name_en plan_name_en, pl.name_ar plan_name_ar FROM payments p JOIN users u ON u.id=p.user_id LEFT JOIN plans pl ON pl.id=p.plan_id ORDER BY p.created_at DESC LIMIT 500') });
    }
    const payReviewMatch = path.match(/^\/api\/admin\/payments\/(\d+)\/review$/);
    if (payReviewMatch && method === 'POST') {
      const { status } = await readBody();
      if (!['paid', 'failed', 'refunded'].includes(status)) return json({ error: 'bad_status' }, 400);
      const ok = await activatePayment(db, Number(payReviewMatch[1]), status, user.id);
      if (!ok) return json({ error: 'not_found' }, 404);
      await auth.audit(db, user.id, 'admin_review_payment', 'payment', payReviewMatch[1], status, ip);
      return json({ ok: true });
    }
    const planPutMatch = path.match(/^\/api\/admin\/plans\/([a-z0-9-]+)$/);
    if (planPutMatch && method === 'PUT') {
      const p = await db.get('SELECT id FROM plans WHERE code=?', planPutMatch[1]);
      if (!p) return json({ error: 'not_found' }, 404);
      const body = await readBody();
      const fields = ['name_ar', 'name_en', 'price_monthly', 'price_annual', 'generations_limit', 'tools_limit', 'projects_limit', 'credits_monthly', 'active'];
      const sets = [], vals = [];
      for (const f of fields) if (body[f] !== undefined) { sets.push(`${f}=?`); vals.push(body[f]); }
      if (sets.length) await db.run(`UPDATE plans SET ${sets.join(',')} WHERE id=?`, ...vals, p.id);
      await auth.audit(db, user.id, 'admin_update_plan', 'plan', planPutMatch[1], JSON.stringify(body), ip);
      return json({ ok: true });
    }
    if (path === '/api/admin/tickets' && method === 'GET') {
      return json({ tickets: await db.all('SELECT t.*, u.email FROM support_tickets t JOIN users u ON u.id=t.user_id ORDER BY t.updated_at DESC LIMIT 500') });
    }
    const ticketReplyMatch = path.match(/^\/api\/admin\/tickets\/(\d+)\/reply$/);
    if (ticketReplyMatch && method === 'POST') {
      const t = await db.get('SELECT id FROM support_tickets WHERE id=?', Number(ticketReplyMatch[1]));
      if (!t) return json({ error: 'not_found' }, 404);
      const body = await readBody();
      await db.run('INSERT INTO ticket_messages (ticket_id, sender_id, body) VALUES (?,?,?)', t.id, user.id, String(body.body || '').slice(0, 4000));
      await db.run(`UPDATE support_tickets SET status=?, updated_at=datetime('now') WHERE id=?`, body.close ? 'closed' : 'answered', t.id);
      return json({ ok: true });
    }
    if (path === '/api/admin/settings' && method === 'GET') {
      const rows = await db.all('SELECT key,value FROM admin_settings');
      return json({ settings: rows.map((r) => ({ key: r.key, value: /key|secret|token/i.test(r.key) ? (r.value ? '•••set•••' : '') : r.value })) });
    }
    if (path === '/api/admin/settings' && method === 'PUT') {
      const { key, value } = await readBody();
      if (!/^[a-z0-9_]{2,60}$/i.test(String(key || ''))) return json({ error: 'bad_key' }, 400);
      await auth.setSetting(db, key, value);
      await auth.audit(db, user.id, 'admin_set_setting', 'setting', key, '', ip);
      return json({ ok: true });
    }
    if (path === '/api/admin/audit' && method === 'GET') {
      return json({ logs: await db.all('SELECT a.*, u.email FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC LIMIT 300') });
    }
    return json({ error: 'not_found' }, 404);
  }

  // ---- AI Video Studio: script, storyboard and voice-over ----
  // The provider key stays here; the browser never sees it.
  if (path === '/api/studio/health' && method === 'POST') {
    let cfg = { providers: [] };
    try { cfg = await aiw.aiConfig(db, env); } catch (e) {}
    const p = (cfg.providers || [])[0];
    const groq = (cfg.providers || []).some(x => /groq\.com/.test(x.baseUrl || ''));
    return json({ ok: !!(user && p), auth: !!user, ai: !!p, tts: true, ttsEngine: 'edge-ar-EG', groq: groq, models: (cfg.providers || []).map(x => x.model), error: !user ? 'auth_required' : (p ? '' : 'no_provider') });
  }

  if (path === '/api/studio/script' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    if (await rateLimitedDb(db, `st:${user.id}`, 60000, 20)) return json({ error: 'rate_limited' }, 429);
    const body = await readBody();
    const raw = Array.isArray(body.messages) ? body.messages.slice(0, 6) : null;
    if (!raw || !raw.length) return json({ error: 'no_messages' }, 400);
    const messages = raw.map(m => ({ role: m.role === 'system' ? 'system' : 'user', content: String(m.content || '').slice(0, 12000) }));
    if (body.json) messages.push({ role: 'system', content: 'Return only a single valid JSON object. No markdown fences, no commentary, no text before or after the JSON.' });
    let cfg;
    try { cfg = await aiw.aiConfig(db, env); } catch (e) { return json({ error: 'ai_config_error' }, 503); }
    if (!(cfg.providers || []).length) return json({ error: 'ai_not_configured' }, 503);
    try {
      const text = await aiw.chat(cfg, messages, { maxTokens: Math.min(4000, Number(body.max_tokens) || 3000) });
      if (!text) return json({ error: 'empty' }, 502);
      return json({ ok: true, text, engine: cfg.providers[0].name });
    } catch (e) {
      return json({ error: 'llm_failed', detail: String(e.message || e).slice(0, 200) }, 502);
    }
  }

  if (path === '/api/studio/voice' && method === 'POST') {
    if (!user) return json({ error: 'auth_required' }, 401);
    if (await rateLimitedDb(db, `sv:${user.id}`, 60000, 80)) return json({ error: 'rate_limited' }, 429);
    const body = await readBody();
    const text = String(body.text || '').trim().slice(0, 400);
    if (!text) return json({ error: 'empty' }, 400);
    const voice = String(body.voice || '');
    let edgeError = '';

    // 1) Free Egyptian/multilingual engine (no key, no terms gate).
    if (/^[a-z]{2,3}-[A-Z]{2}-[A-Za-z0-9]{2,20}Neural$/.test(voice)) {
      try {
        const mp3 = await edge.synthesize(text, voice);
        return new Response(mp3, { status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' } });
      } catch (e) {
        edgeError = String((e && e.message) || e).slice(0, 120);
      }
    }

    // 2) Groq Orpheus (needs the org admin to accept the model terms).
    let cfg;
    try { cfg = await aiw.aiConfig(db, env); } catch (e) { return json({ error: 'ai_config_error', detail: edgeError }, 503); }
    const p = (cfg.providers || []).find(x => /groq\.com/.test(x.baseUrl || ''));
    if (!p) return json({ error: 'tts_not_configured', detail: edgeError }, 503);
    const modelId = body.model === 'canopylabs/orpheus-v1-english' ? 'canopylabs/orpheus-v1-english' : 'canopylabs/orpheus-arabic-saudi';
    const gvoice = /^[a-z]{3,20}$/.test(voice) ? voice : 'fahad';
    try {
      const r = await fetch('https://api.groq.com/openai/v1/audio/speech', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + p.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: modelId, input: text.slice(0, 200), voice: gvoice, response_format: 'wav' }),
      });
      if (!r.ok) {
        const d = await r.text().catch(() => '');
        return json({ error: 'tts_failed', detail: (edgeError ? 'edge:' + edgeError + ' | ' : '') + d.slice(0, 160) }, 502);
      }
      const buf = await r.arrayBuffer();
      return new Response(buf, { status: 200, headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' } });
    } catch (e) {
      return json({ error: 'tts_error', detail: (edgeError ? 'edge:' + edgeError + ' | ' : '') + String(e.message || e).slice(0, 160) }, 502);
    }
  }

  if (path === '/api/health' && method === 'GET') {
    return json({ ok: true, ai: await aiw.aiEnabled(db, env), ts: new Date().toISOString() });
  }

  return json({ error: 'not_found' }, 404);
        }
