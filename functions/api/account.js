// EDARA Phase 4: account center API (/api/account) - subscription state, usage, referral.
// Self-contained Pages Function; does not touch the main worker router.
import { makeDb } from '../../worker/dbw.js';
import * as auth from '../../worker/authw.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

async function ensureTables(db) {
  await db.run(`CREATE TABLE IF NOT EXISTS referrals (id INTEGER PRIMARY KEY AUTOINCREMENT, referrer_id INTEGER NOT NULL, referred_id INTEGER NOT NULL UNIQUE, code TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at TEXT DEFAULT CURRENT_TIMESTAMP, rewarded_at TEXT)`);
}

// stable, non-guessable-ish code from the user id (no storage needed)
function codeFor(userId) {
  const n = (Number(userId) * 7919 + 104729) % 2176782336; // 36^6
  const s = n.toString(36).toUpperCase().padStart(6, '0');
  return 'ED' + s.slice(0, 4) + s.slice(4, 6);
}

const REWARD_REFERRER = 10;
const REWARD_REFERRED = 5;

async function buildAccount(db, user) {
  const plan = await auth.activePlan(db, user.id);
  const balance = await auth.creditBalance(db, user.id);
  const sums = await db.get(`SELECT COALESCE(SUM(CASE WHEN delta > 0 THEN delta END),0) earned, COALESCE(SUM(CASE WHEN delta < 0 THEN -delta END),0) used FROM credits WHERE user_id=?`, user.id);
  const usage = {};
  for (const action of ['mode', 'tool', 'doc', 'board', 'advisor']) {
    const row = await db.get(`SELECT COUNT(*) c FROM ai_usage WHERE user_id=? AND action=? AND date(created_at)=date('now')`, user.id, action);
    usage[action] = row ? row.c : 0;
  }
  const sub = await db.get(`SELECT s.id, s.status, s.period, s.started_at, s.ends_at, p.code plan_code, p.name_ar, p.name_en, p.price_monthly
    FROM subscriptions s LEFT JOIN plans p ON p.id = s.plan_id
    WHERE s.user_id=? AND s.status IN ('active','canceled') ORDER BY s.id DESC LIMIT 1`, user.id);
  let daysLeft = null;
  if (sub && sub.ends_at) {
    const ms = new Date(String(sub.ends_at).replace(' ', 'T') + 'Z').getTime() - Date.now();
    daysLeft = Math.max(0, Math.ceil(ms / 86400000));
  }
  await ensureTables(db);
  // lazy rewards: referred users who have a paid payment unlock both rewards
  const pending = await db.all(`SELECT r.id, r.referred_id FROM referrals r WHERE r.referrer_id=? AND r.status='pending'`, user.id);
  let grantedNow = 0;
  for (const p of pending) {
    const paid = await db.get(`SELECT COUNT(*) c FROM payments WHERE user_id=? AND status='paid'`, p.referred_id);
    if (paid && paid.c > 0) {
      await auth.addCredits(db, user.id, REWARD_REFERRER, `referral:bonus:${p.referred_id}`);
      await auth.addCredits(db, p.referred_id, REWARD_REFERRED, `referral:welcome:${user.id}`);
      await db.run(`UPDATE referrals SET status='rewarded', rewarded_at=datetime('now') WHERE id=?`, p.id);
      grantedNow += 1;
    }
  }
  const invites = await db.get(`SELECT COUNT(*) c, COALESCE(SUM(CASE WHEN status='rewarded' THEN 1 ELSE 0 END),0) rewarded FROM referrals WHERE referrer_id=?`, user.id);
  const mine = await db.get(`SELECT referrer_id, status FROM referrals WHERE referred_id=?`, user.id);
  let referrerCode = null;
  if (mine) {
    const r = await db.get(`SELECT id FROM users WHERE id=?`, mine.referrer_id);
    if (r) referrerCode = codeFor(mine.referrer_id);
  }
  const finalBalance = await auth.creditBalance(db, user.id);
  return {
    user: { id: user.id, email: user.email, name: user.name, currency: user.currency || 'EGP', role: user.role },
    plan: { code: plan.code, name_ar: plan.name_ar, name_en: plan.name_en, price_monthly: plan.price_monthly, credits_monthly: plan.credits_monthly, generations_limit: plan.generations_limit, tools_limit: plan.tools_limit, projects_limit: plan.projects_limit },
    credits: { balance: finalBalance, earned: sums ? sums.earned : 0, used: sums ? sums.used : 0 },
    usage_today: usage,
    subscription: sub ? { status: sub.status, period: sub.period, started_at: sub.started_at, ends_at: sub.ends_at, plan_code: sub.plan_code, name_ar: sub.name_ar, name_en: sub.name_en, price_monthly: sub.price_monthly, days_left: daysLeft } : null,
    referral: {
      code: codeFor(user.id), link: 'https://edara-ai.pages.dev/?ref=' + codeFor(user.id),
      invites: invites ? invites.c : 0, rewarded: invites ? invites.rewarded : 0,
      referred_by: mine ? { code: referrerCode, status: mine.status } : null,
      reward_referrer: REWARD_REFERRER, reward_referred: REWARD_REFERRED,
    },
    granted_now: grantedNow,
  };
}

export async function onRequestGet(context) {
  try {
    const db = makeDb(context.env.DB);
    const cookies = auth.parseCookies(context.request);
    const user = await auth.getUserByToken(db, cookies.ab_session);
    if (!user) return json({ error: 'auth_required' }, 401);
    return json(await buildAccount(db, user));
  } catch (e) {
    return json({ error: 'account_failed', detail: String(e.message || e).slice(0, 160) }, 500);
  }
}

export async function onRequestPost(context) {
  try {
    const db = makeDb(context.env.DB);
    const cookies = auth.parseCookies(context.request);
    const user = await auth.getUserByToken(db, cookies.ab_session);
    if (!user) return json({ error: 'auth_required' }, 401);
    let body = {};
    try { body = await context.request.json(); } catch (e) {}
    const action = String(body.action || '');

    if (action === 'claim_ref') {
      await ensureTables(db);
      const code = String(body.code || '').trim().toUpperCase().slice(0, 12);
      if (!code) return json({ error: 'code_required' }, 400);
      const existing = await db.get(`SELECT id FROM referrals WHERE referred_id=?`, user.id);
      if (existing) return json({ error: 'already_referred' }, 409);
      // find the owner of this code among users (bounded scan; codes are derived from ids)
      const candidates = await db.all(`SELECT id FROM users ORDER BY id DESC LIMIT 5000`);
      let referrer = null;
      for (const c of candidates) { if (codeFor(c.id) === code && c.id !== user.id) { referrer = c.id; break; } }
      if (!referrer) return json({ error: 'unknown_code' }, 404);
      await db.run(`INSERT INTO referrals (referrer_id, referred_id, code, status) VALUES (?,?,?,'pending')`, referrer, user.id, code);
      return json({ ok: true, status: 'pending' }, 200);
    }

    if (action === 'cancel_subscription') {
      const sub = await db.get(`SELECT s.id, s.plan_id, p.code plan_code, p.price_monthly FROM subscriptions s LEFT JOIN plans p ON p.id = s.plan_id WHERE s.user_id=? AND s.status='active' ORDER BY s.id DESC LIMIT 1`, user.id);
      if (!sub) return json({ error: 'no_active_subscription' }, 404);
      if (!sub.price_monthly || sub.plan_code === 'free') return json({ error: 'free_plan_no_renewal' }, 400);
      await db.run(`UPDATE subscriptions SET status='canceled' WHERE id=?`, sub.id);
      await auth.audit(db, user.id, 'subscription_cancel', 'subscription', sub.id, 'user requested no renewal', context.request.headers.get('cf-connecting-ip') || '');
      return json({ ok: true, status: 'canceled' });
    }

    return json({ error: 'unknown_action' }, 400);
  } catch (e) {
    return json({ error: 'account_failed', detail: String(e.message || e).slice(0, 160) }, 500);
  }
}

export async function onRequest(context) {
  if (context.request.method === 'GET') return onRequestGet(context);
  if (context.request.method === 'POST') return onRequestPost(context);
  return new Response('Method Not Allowed', { status: 405 });
}
