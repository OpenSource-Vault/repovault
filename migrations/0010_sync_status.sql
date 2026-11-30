
CREATE TABLE IF NOT EXISTS index_sync_status (
 id INTEGER PRIMARY KEY CHECK(id=1),
 revision INTEGER NOT NULL DEFAULT 0,
 checked_at INTEGER NOT NULL DEFAULT 0,
 state TEXT NOT NULL DEFAULT 'unchecked',
 detail TEXT NOT NULL DEFAULT '',
 checked_digest TEXT NOT NULL DEFAULT '',
 verified_at INTEGER NOT NULL DEFAULT 0,
 verified_digest TEXT NOT NULL DEFAULT '',
 snapshot_created_at TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS release_watch (
 resource_id INTEGER PRIMARY KEY REFERENCES resources(id) ON DELETE CASCADE,
 source TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 0,
 checked_at INTEGER NOT NULL DEFAULT 0,
 state TEXT NOT NULL DEFAULT 'unchecked',
 baseline_id INTEGER NOT NULL DEFAULT 0,
 baseline_tag TEXT NOT NULL DEFAULT '',
 latest_id INTEGER NOT NULL DEFAULT 0,
 latest_tag TEXT NOT NULL DEFAULT '',
 published_at TEXT NOT NULL DEFAULT '',
 detail TEXT NOT NULL DEFAULT ''
);
