// Billing: plans listing, manual payment requests (pending->paid via admin review),
// provider webhook stub. Never trusts client-side success; no card data stored.
const express = require('express');
const db = require('../db');
const { requireAuth, requireAdmin, addCredits, audit, getSetting } = require('../lib/auth');
const router = express.Router();

router.get('/plans', (req, res) => {
  res.json({ plans: db.prepare('SELECT code,name_ar,name_en,price_monthly,price_annual,generations_limit,tools_limit,projects_limit,credits_monthly,features FROM plans WHERE active=1 ORDER BY sort_order').all() });
});

// Request a subscription upgrade -> creates a PENDING payment (manual or provider)
router.post('/subscribe', requireAuth, (req, res) => {
  const { plan_code, period, method, reference } = req.body || {};
  const plan = db.prepare('SELECT * FROM plans WHERE code=? AND active=1').get(String(plan_code || ''));
  if (!plan) return res.status(404).json({ error: 'unknown_plan' });
  if (plan.code === 'free') return res.status(400).json({ error: 'free_is_default' });
  const amount = period === 'annual' ? plan.price_annual : plan.price_monthly;
  const info = db.prepare('INSERT INTO payments (user_id, plan_id, amount, currency, method, status, reference) VALUES (?,?,?,?,?,?,?)')
    .run(req.user.id, plan.id, amount, 'USD', ['manual', 'provider'].includes(method) ? method : 'manual', 'pending', String(reference || '').slice(0, 200));
  audit(req.user.id, 'payment_request', 'payment', info.lastInsertRowid, `${plan.code}/${period || 'monthly'}/${amount}`, req.ip);
  res.json({ ok: true, payment_id: info.lastInsertRowid, status: 'pending',
    instructions: getSetting('manual_payment_instructions', 'Contact support to complete payment. Your plan activates after admin confirmation.') });
});

router.get('/payments', requireAuth, (req, res) => {
  res.json({ payments: db.prepare('SELECT id,amount,currency,method,status,reference,created_at FROM payments WHERE user_id=? ORDER BY created_at DESC').all(req.user.id) });
});

// Provider webhook stub: verifies a shared secret when configured; activates on paid.
router.post('/webhook/:provider', express.json({ limit: '256kb' }), (req, res) => {
  const secret = getSetting(`webhook_secret_${req.params.provider}`, '');
  if (!secret) return res.status(501).json({ error: 'provider_not_configured', provider: req.params.provider });
  const sig = req.headers['x-webhook-secret'] || '';
  if (sig !== secret) return res.status(401).json({ error: 'bad_signature' });
  const { payment_id, status } = req.body || {};
  if (!payment_id || !['paid', 'failed', 'refunded'].includes(status)) return res.status(400).json({ error: 'bad_payload' });
  activatePayment(Number(payment_id), status, null);
  res.json({ ok: true });
});

// Activate a paid payment: grants the subscription. Shared by webhook + admin review.
function activatePayment(paymentId, newStatus, reviewerId) {
  const pay = db.prepare('SELECT * FROM payments WHERE id=?').get(paymentId);
  if (!pay) return false;
  db.prepare(`UPDATE payments SET status=?, reviewed_by=?, reviewed_at=datetime('now') WHERE id=?`).run(newStatus, reviewerId, paymentId);
  if (newStatus === 'paid') {
    db.prepare(`UPDATE subscriptions SET status='expired', ends_at=datetime('now') WHERE user_id=? AND status='active'`).run(pay.user_id);
    db.prepare(`INSERT INTO subscriptions (user_id, plan_id, status, period, ends_at) VALUES (?,?,?,?, datetime('now','+1 month'))`)
      .run(pay.user_id, pay.plan_id, 'active', 'monthly');
    const plan = db.prepare('SELECT * FROM plans WHERE id=?').get(pay.plan_id);
    if (plan && plan.credits_monthly > 0) addCredits(pay.user_id, plan.credits_monthly, `plan_${plan.code}`);
    db.prepare('INSERT INTO notifications (user_id, kind, title, body) VALUES (?,?,?,?)')
      .run(pay.user_id, 'billing', 'Subscription activated', `Plan ${plan ? plan.code : ''} is now active.`);
  }
  return true;
}
module.exports = router;
module.exports.activatePayment = activatePayment;
