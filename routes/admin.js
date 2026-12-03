// Admin control center
const express = require('express');
const db = require('../db');
const { requireAdmin, setSetting, getSetting, audit } = require('../lib/auth');
const { activatePayment } = require('./billing');
const router = express.Router();
router.use(requireAdmin);

router.get('/stats', (req, res) => {
  res.json({
    users: db.prepare('SELECT COUNT(*) c FROM users').get().c,
    projects: db.prepare('SELECT COUNT(*) c FROM business_projects').get().c,
    generations_today: db.prepare(`SELECT COUNT(*) c FROM ai_usage WHERE date(created_at)=date('now')`).get().c,
    pending_payments: db.prepare(`SELECT COUNT(*) c FROM payments WHERE status='pending'`).get().c,
    open_tickets: db.prepare(`SELECT COUNT(*) c FROM support_tickets WHERE status='open'`).get().c,
  });
});

router.get('/users', (req, res) => {
  res.json({ users: db.prepare('SELECT id,email,name,role,status,preferred_lang,created_at FROM users ORDER BY created_at DESC LIMIT 500').all() });
});
router.put('/users/:id', (req, res) => {
  const { role, status } = req.body || {};
  db.prepare('UPDATE users SET role=COALESCE(?,role), status=COALESCE(?,status) WHERE id=?')
    .run(['user','admin'].includes(role) ? role : null, ['active','suspended'].includes(status) ? status : null, req.params.id);
  audit(req.user.id, 'admin_update_user', 'user', req.params.id, JSON.stringify({ role, status }), req.ip);
  res.json({ ok: true });
});

router.get('/payments', (req, res) => {
  res.json({ payments: db.prepare('SELECT p.*, u.email, pl.code plan_code FROM payments p JOIN users u ON u.id=p.user_id LEFT JOIN plans pl ON pl.id=p.plan_id ORDER BY p.created_at DESC LIMIT 500').all() });
});
router.post('/payments/:id/review', (req, res) => {
  const { status } = req.body || {};
  if (!['paid', 'failed', 'refunded'].includes(status)) return res.status(400).json({ error: 'bad_status' });
  const ok = activatePayment(Number(req.params.id), status, req.user.id);
  if (!ok) return res.status(404).json({ error: 'not_found' });
  audit(req.user.id, 'admin_review_payment', 'payment', req.params.id, status, req.ip);
  res.json({ ok: true });
});

router.put('/plans/:code', (req, res) => {
  const p = db.prepare('SELECT id FROM plans WHERE code=?').get(req.params.code);
  if (!p) return res.status(404).json({ error: 'not_found' });
  const fields = ['name_ar','name_en','price_monthly','price_annual','generations_limit','tools_limit','projects_limit','credits_monthly','active'];
  const sets = [], vals = [];
  for (const f of fields) if (req.body[f] !== undefined) { sets.push(`${f}=?`); vals.push(req.body[f]); }
  if (sets.length) db.prepare(`UPDATE plans SET ${sets.join(',')} WHERE id=?`).run(...vals, p.id);
  audit(req.user.id, 'admin_update_plan', 'plan', req.params.code, JSON.stringify(req.body), req.ip);
  res.json({ ok: true });
});

router.get('/tickets', (req, res) => {
  res.json({ tickets: db.prepare('SELECT t.*, u.email FROM support_tickets t JOIN users u ON u.id=t.user_id ORDER BY t.updated_at DESC LIMIT 500').all() });
});
router.post('/tickets/:id/reply', (req, res) => {
  const t = db.prepare('SELECT id FROM support_tickets WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'not_found' });
  db.prepare('INSERT INTO ticket_messages (ticket_id, sender_id, body) VALUES (?,?,?)').run(t.id, req.user.id, String(req.body.body || '').slice(0, 4000));
  db.prepare(`UPDATE support_tickets SET status=?, updated_at=datetime('now') WHERE id=?`).run(req.body.close ? 'closed' : 'answered', t.id);
  res.json({ ok: true });
});

router.get('/settings', (req, res) => {
  const rows = db.prepare('SELECT key,value FROM admin_settings').all();
  // never leak secrets to the UI: mask key-like values
  res.json({ settings: rows.map(r => ({ key: r.key, value: /key|secret|token/i.test(r.key) ? (r.value ? '•••set•••' : '') : r.value })) });
});
router.put('/settings', (req, res) => {
  const { key, value } = req.body || {};
  if (!/^[a-z0-9_]{2,60}$/i.test(String(key || ''))) return res.status(400).json({ error: 'bad_key' });
  setSetting(key, value);
  audit(req.user.id, 'admin_set_setting', 'setting', key, '', req.ip);
  res.json({ ok: true });
});

router.get('/audit', (req, res) => {
  res.json({ logs: db.prepare('SELECT a.*, u.email FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC LIMIT 300').all() });
});

module.exports = router;
