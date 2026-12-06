-- EDARA 2.0 Business Copilot (also created lazily by the API on first use)
CREATE TABLE IF NOT EXISTS copilot_studies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT, idea TEXT, currency TEXT, city TEXT, lang TEXT DEFAULT 'ar',
  inputs TEXT, model TEXT, sections TEXT,
  engine TEXT DEFAULT 'local', ai_error TEXT, status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_copilot_user ON copilot_studies(user_id, updated_at);

CREATE TABLE IF NOT EXISTS report_unlocks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  study_id INTEGER,
  payment_id INTEGER,
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
-- one-off report payments live in `payments` with kind='report' and reference='report:<study_id>'
ALTER TABLE payments ADD COLUMN kind TEXT;
