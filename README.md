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
