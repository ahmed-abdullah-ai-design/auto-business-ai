// Auth: bcrypt password hashing, token sessions, middleware, rate limiting
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../db');

const SESSION_DAYS = 30;

function hashPassword(pw) { return bcrypt.hashSync(pw, 10); }
function checkPassword(pw, hash) { return bcrypt.compareSync(pw, hash); }

function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?,?, datetime('now', '+${SESSION_DAYS} days'))`).run(token, userId);
  return token;
}
function destroySession(token) { db.prepare('DELETE FROM sessions WHERE token=?').run(token); }

function getUserByToken(token) {
  if (!token) return null;
  const row = db.prepare(`
    SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > datetime('now') AND u.status = 'active'`).get(token);
  return row || null;
}

// Middleware: attaches req.user (or null)
function attachUser(req, res, next) {
  req.user = getUserByToken(req.cookies && req.cookies.ab_session);
  next();
}
function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'auth_required' });
  next();
}
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ error: 'admin_required' });
  next();
}

// Simple in-memory rate limiter (per key per window)
const buckets = new Map();
function rateLimit({ windowMs = 60000, max = 60, keyFn = (req) => req.ip }) {
  return (req, res, next) => {
    const key = keyFn(req);
    const now = Date.now();
    let b = buckets.get(key);
    if (!b || now - b.start > windowMs) { b = { start: now, count: 0 }; buckets.set(key, b); }
    b.count++;
    if (buckets.size > 10000) { // gc
      for (const [k, v] of buckets) if (now - v.start > windowMs) buckets.delete(k);
    }
    if (b.count > max) return res.status(429).json({ error: 'rate_limited', retry_after_ms: windowMs - (now - b.start) });
    next();
  };
}

function audit(actorId, action, entity, entityId, detail, ip) {
  db.prepare('INSERT INTO audit_logs (actor_id, action, entity, entity_id, detail, ip) VALUES (?,?,?,?,?,?)')
    .run(actorId, action, entity || null, entityId != null ? String(entityId) : null, detail || '', ip || null);
}

function getSetting(key, fallback = '') {
  const r = db.prepare('SELECT value FROM admin_settings WHERE key=?').get(key);
  return r ? r.value : fallback;
}
function setSetting(key, value) {
  db.prepare('INSERT INTO admin_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, String(value));
}

// AI credits balance
function creditBalance(userId) {
  return db.prepare('SELECT COALESCE(SUM(delta),0) AS b FROM credits WHERE user_id=?').get(userId).b;
}
function addCredits(userId, delta, reason) {
  db.prepare('INSERT INTO credits (user_id, delta, reason) VALUES (?,?,?)').run(userId, delta, reason || '');
}

// Active subscription -> plan (falls back to free)
function activePlan(userId) {
  const row = db.prepare(`
    SELECT p.* FROM subscriptions s JOIN plans p ON p.id = s.plan_id
    WHERE s.user_id=? AND s.status='active' AND (s.ends_at IS NULL OR s.ends_at > datetime('now'))
    ORDER BY p.price_monthly DESC LIMIT 1`).get(userId);
  if (row) return row;
  return db.prepare(`SELECT * FROM plans WHERE code='free'`).get();
}

module.exports = { hashPassword, checkPassword, createSession, destroySession, getUserByToken, attachUser, requireAuth, requireAdmin, rateLimit, audit, getSetting, setSetting, creditBalance, addCredits, activePlan };
