// Worker auth: bcrypt password hashing, D1-backed token sessions, audit, settings, credits.
import bcrypt from 'bcryptjs';

const SESSION_DAYS = 30;

export function hashPassword(pw) { return bcrypt.hashSync(pw, 10); }
export function checkPassword(pw, hash) { return bcrypt.compareSync(pw, hash); }

function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function createSession(db, userId) {
  const token = randomToken();
  await db.run(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?,?, datetime('now', '+${SESSION_DAYS} days'))`, token, userId);
  return token;
}
export async function destroySession(db, token) { await db.run('DELETE FROM sessions WHERE token=?', token); }

export async function getUserByToken(db, token) {
  if (!token) return null;
  const row = await db.get(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > datetime('now') AND u.status = 'active'`, token);
  return row || null;
}

export function parseCookies(request) {
  const header = request.headers.get('Cookie') || '';
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > -1) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function sessionCookie(token) {
  return `ab_session=${token}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=${30 * 86400}`;
}
export function clearCookie() {
  return 'ab_session=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0';
}

export async function audit(db, actorId, action, entity, entityId, detail, ip) {
  await db.run('INSERT INTO audit_logs (actor_id, action, entity, entity_id, detail, ip) VALUES (?,?,?,?,?,?)',
    actorId, action, entity || null, entityId != null ? String(entityId) : null, detail || '', ip || null);
}

export async function getSetting(db, key, fallback = '') {
  const r = await db.get('SELECT value FROM admin_settings WHERE key=?', key);
  return r ? r.value : fallback;
}
export async function setSetting(db, key, value) {
  await db.run('INSERT INTO admin_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, String(value));
}

export async function creditBalance(db, userId) {
  return (await db.get('SELECT COALESCE(SUM(delta),0) AS b FROM credits WHERE user_id=?', userId)).b;
}
export async function addCredits(db, userId, delta, reason) {
  await db.run('INSERT INTO credits (user_id, delta, reason) VALUES (?,?,?)', userId, delta, reason || '');
}

export async function activePlan(db, userId) {
  const row = await db.get(
    `SELECT p.* FROM subscriptions s JOIN plans p ON p.id = s.plan_id
     WHERE s.user_id=? AND s.status='active' AND (s.ends_at IS NULL OR s.ends_at > datetime('now'))
     ORDER BY p.price_monthly DESC LIMIT 1`, userId);
  if (row) return row;
  return db.get(`SELECT * FROM plans WHERE code='free'`);
}

// Per-isolate best-effort rate limiter
const buckets = new Map();
export function rateLimited(key, windowMs, max) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || now - b.start > windowMs) { b = { start: now, count: 0 }; buckets.set(key, b); }
  b.count++;
  if (buckets.size > 10000) for (const [k, v] of buckets) if (now - v.start > windowMs) buckets.delete(k);
  return b.count > max;
}
