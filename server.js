// AUTO BUSINESS AI - server entry
const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const db = require('./db');
const { attachUser, rateLimit, getSetting } = require('./lib/auth');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '512kb' }));
app.use(cookieParser());
app.use(attachUser);

// Security headers
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use('/api/', rateLimit({ windowMs: 60000, max: 300 }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api', require('./routes/app'));
app.use('/api/billing', require('./routes/billing'));
app.use('/api/admin', require('./routes/admin'));

app.get('/api/health', (req, res) => {
  const { aiEnabled } = require('./lib/ai');
  res.json({ ok: true, version: '0.1.0', ai_enabled: aiEnabled(), time: new Date().toISOString() });
});
app.get('/api/public-config', (req, res) => {
  res.json({
    brand: 'AUTO BUSINESS AI',
    tagline_en: 'Your Idea. Your Business. Your Future.',
    tagline_ar: 'من مجرد فكرة إلى مشروع حقيقي قابل للتنفيذ.',
    ai_enabled: require('./lib/ai').aiEnabled(),
  });
});

app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));
app.get('/sitemap.xml', (req, res) => {
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${req.protocol}://${req.get('host')}/</loc></url></urlset>`);
});
app.get('/robots.txt', (req, res) => res.type('text/plain').send('User-agent: *\nAllow: /\nSitemap: ' + `${req.protocol}://${req.get('host')}/sitemap.xml\n`));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

// JSON error handler
app.use((err, req, res, next) => {
  console.error('error:', err.message);
  res.status(err.status || 500).json({ error: 'server_error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`AUTO BUSINESS AI running on :${PORT}`));
