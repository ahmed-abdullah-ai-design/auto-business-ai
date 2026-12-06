# AUTO BUSINESS AI

Your Idea. Your Business. Your Future. | من مجرد فكرة إلى مشروع حقيقي قابل للتنفيذ.

A multilingual (Arabic RTL / English) SaaS platform that turns a business idea into a structured, practical launch package: 10 business generation modes, 25 specialized business tools, project workspace, subscriptions with manual payment review, admin control center, and support system.

## Run

```bash
npm install
npm start        # http://localhost:3000
```

Environment variables:
- `PORT` - listen port (default 3000)
- `DB_PATH` - SQLite file location (default ./data/autobusiness.db)
- `COOKIE_SECURE=1` - enable in production (HTTPS)
- `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` - optional OpenAI-compatible AI provider; without a key the built-in structured engine serves all tools (results are labeled "local engine", never faked as AI)

First registered account becomes the admin.

## Architecture
- `server.js` - Express entry, security headers, static SPA
- `db.js` - SQLite schema + migrations + plan seeding
- `lib/auth.js` - sessions, bcrypt, rate limiting, audit, credits, plan resolution
- `lib/ai.js` - AI provider integration (optional)
- `lib/generators.js` + `lib/gen/*` - 25 tools + 10 modes
- `routes/` - auth, app, billing, admin
- `public/` - bilingual SPA (RTL/LTR)

## Live deployments
- Permanent (Cloudflare Pages + D1): https://auto-business-ai.pages.dev
- Demo (Back4app, temporary URL): https://autobusinessai-hcm9p5m9.back4.app

## EDARA 2.0 — Business Copilot (Dec 2026)

Live: https://edara-ai.pages.dev (`#/copilot`, `#/studies`, `#/report/<id>`).

- `lib/copilot.js` — the whole financial model, no AI involved: 12-month units/revenue/variable/fixed/net
  per month, monthly cash balance from month 0 (capital − setup costs), break-even units and month,
  payback month, a 6-case sensitivity table and warnings when the numbers are dangerous.
  It never states a market size, a competitor or a demand figure: qualitative sections either come
  from AI or fall back to a framework that names exactly what the founder must source themselves.
- `worker/api.js` — `/api/copilot/*`:
  - `POST /study` (1 credit, plan daily limit, AI pass is a single attempt so a slow provider cannot
    hold the request), `POST /study/:id/recalc` (free, recomputes on edited assumptions),
    `PUT /study/:id` (save edits), `DELETE` (archive), `GET /studies`, `GET /study/:id`,
    `GET /compare?ids=`, `POST /study/:id/to-project` (bridge into `business_projects`, deduped),
    `GET /report/:id` (entitlement enforced server-side: the free preview is only the first two
    sections plus the figures summary), `POST /report/:id/unlock` (one-off report purchase as a
    **pending** manual payment, never marked paid).
- Tables are created on first use (`copilot_studies`, `report_unlocks`, `payments.kind`); see
  `migrations/0006_copilot.sql` for the schema.
- One-off report price: admin setting `report_price_egp` (default 149 EGP). Manual payment flow
  unchanged: the admin confirms the transfer and only then does the report unlock.
- Plan tiers are untouched: Free / Basic 99 / Plus 249. `export` in a plan's features includes the
  full report; otherwise it is a one-off purchase.
- Deploying: push to `main` on GitHub and Cloudflare Pages builds it (~1 min). `/css` and `/js` are
  cached for 10 minutes, so `index.html` versions its css/js includes (`?v=N`) — bump it when you
  change a client file or the deploy will look like it did nothing.
