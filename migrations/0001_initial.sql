CREATE TABLE repositories (
 id INTEGER PRIMARY KEY,
 upstream_url TEXT NOT NULL UNIQUE,
 destination TEXT,
 mode TEXT NOT NULL CHECK(mode IN ('star','fork','mirror','snapshot')),
 status TEXT NOT NULL DEFAULT 'pending',
 license TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE sync_runs (
 id INTEGER PRIMARY KEY,
 repository_id INTEGER NOT NULL REFERENCES repositories(id),
 status TEXT NOT NULL,
 started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 finished_at TEXT,
 message TEXT
);
