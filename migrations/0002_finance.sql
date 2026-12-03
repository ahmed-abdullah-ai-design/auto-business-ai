-- P4: financial management (real user-entered data only)
CREATE TABLE IF NOT EXISTS finance_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id INTEGER REFERENCES business_projects(id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK (kind IN ('revenue','expense')),
  amount REAL NOT NULL CHECK (amount >= 0),
  category TEXT NOT NULL DEFAULT 'عام',
  note TEXT NOT NULL DEFAULT '',
  entry_date TEXT NOT NULL DEFAULT (date('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_finance_user ON finance_entries(user_id, entry_date);
