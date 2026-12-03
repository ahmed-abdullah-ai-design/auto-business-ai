const express = require('express');
const db = require('../db');
const { hashPassword, checkPassword, createSession, destroySession, audit, rateLimit, addCredits } = require('../lib/auth');
const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', rateLimit({ windowMs: 60000, max: 10 }), (req, res) => {
  const { email, password, name, lang } = req.body || {};
  if (!EMAIL_RE.test(String(email || ''))) return res.status(400).json({ error: 'invalid_email' });
  if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ error: 'password_too_short' });
  const exists = db.prepare('SELECT id FROM users WHERE email=?').get(email);
  if (exists) return res.status(409).json({ error: 'email_taken' });
  const userCount = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  const role = userCount === 0 ? 'admin' : 'user'; // first registered user becomes admin
  const info = db.prepare('INSERT INTO users (email, password_hash, name, role, preferred_lang) VALUES (?,?,?,?,?)')
    .run(email, hashPassword(password), String(name || '').slice(0, 100), role, lang === 'en' ? 'en' : 'ar');
  const uid = info.lastInsertRowid;
  const freePlan = db.prepare(`SELECT id FROM plans WHERE code='free'`).get();
  db.prepare('INSERT INTO subscriptions (user_id, plan_id, status, period) VALUES (?,?,?,?)').run(uid, freePlan.id, 'active', 'monthly');
  addCredits(uid, 10, 'welcome_free_plan');
  audit(uid, 'register', 'user', uid, email, req.ip);
  const token = createSession(uid);
  res.cookie('ab_session', token, { httpOnly: true, sameSite: 'lax', secure: process.env.COOKIE_SECURE === '1', maxAge: 30 * 864e5 });
  res.json({ ok: true, role });
});

router.post('/login', rateLimit({ windowMs: 60000, max: 10 }), (req, res) => {
  const { email, password } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE email=? AND status=?').get(String(email || ''), 'active');
  if (!user || !checkPassword(String(password || ''), user.password_hash)) {
    return res.status(401).json({ error: 'invalid_credentials' });
  }
  audit(user.id, 'login', 'user', user.id, '', req.ip);
  const token = createSession(user.id);
  res.cookie('ab_session', token, { httpOnly: true, sameSite: 'lax', secure: process.env.COOKIE_SECURE === '1', maxAge: 30 * 864e5 });
  res.json({ ok: true, role: user.role });
});

router.post('/logout', (req, res) => {
  if (req.cookies.ab_session) destroySession(req.cookies.ab_session);
  res.clearCookie('ab_session');
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'auth_required' });
  const { activePlan, creditBalance } = require('../lib/auth');
  const plan = activePlan(req.user.id);
  res.json({
    id: req.user.id, email: req.user.email, name: req.user.name, role: req.user.role,
    lang: req.user.preferred_lang, country: req.user.country, city: req.user.city, currency: req.user.currency,
    plan: { code: plan.code, name_ar: plan.name_ar, name_en: plan.name_en, generations_limit: plan.generations_limit, tools_limit: plan.tools_limit, projects_limit: plan.projects_limit, credits_monthly: plan.credits_monthly },
    credits: creditBalance(req.user.id),
  });
});

router.put('/me', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'auth_required' });
  const { name, lang, country, city, currency } = req.body || {};
  db.prepare(`UPDATE users SET name=COALESCE(?,name), preferred_lang=COALESCE(?,preferred_lang), country=COALESCE(?,country), city=COALESCE(?,city), currency=COALESCE(?,currency), updated_at=datetime('now') WHERE id=?`)
    .run(name ?? null, (lang === 'ar' || lang === 'en') ? lang : null, country ?? null, city ?? null, currency ?? null, req.user.id);
  res.json({ ok: true });
});

module.exports = router;
