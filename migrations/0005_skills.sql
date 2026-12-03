-- P8: skills economy - profiles, opportunities, community reviews
CREATE TABLE IF NOT EXISTS skill_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  role_type TEXT NOT NULL DEFAULT 'freelancer' CHECK (role_type IN ('entrepreneur','freelancer','professional','investor','business_owner','team')),
  title TEXT NOT NULL DEFAULT '',
  skills TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  portfolio_url TEXT NOT NULL DEFAULT '',
  availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available','busy','not_available')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS opportunities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'project' CHECK (kind IN ('project','freelance','cofounder','investment','hiring')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  skills_needed TEXT NOT NULL DEFAULT '',
  budget_text TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_opportunities_status ON opportunities(status, kind);
CREATE TABLE IF NOT EXISTS skill_reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reviewer_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (profile_user_id, reviewer_user_id)
);
CREATE INDEX IF NOT EXISTS idx_skill_reviews_profile ON skill_reviews(profile_user_id);
