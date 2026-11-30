CREATE TABLE resources (
  id INTEGER PRIMARY KEY,
  upstream_url TEXT NOT NULL UNIQUE COLLATE NOCASE,
  mode TEXT NOT NULL CHECK(mode IN ('star','fork','mirror','snapshot')),
  category TEXT NOT NULL DEFAULT 'other',
  tags TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'registered' CHECK(status IN ('registered','paused')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
