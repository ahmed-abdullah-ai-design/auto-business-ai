-- P6: document center (proposals / quotations / contracts, user-generated content only)
CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('proposal','quotation','contract')),
  title TEXT NOT NULL,
  input TEXT NOT NULL DEFAULT '{}',
  content_md TEXT NOT NULL,
  engine TEXT NOT NULL DEFAULT 'local' CHECK (engine IN ('local','ai')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_documents_user ON documents(user_id, kind);
