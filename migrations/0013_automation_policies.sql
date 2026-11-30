CREATE TABLE IF NOT EXISTS automation_policies (
 queue_id TEXT PRIMARY KEY REFERENCES automation_queue(id), resource_id INTEGER NOT NULL UNIQUE REFERENCES resources(id),
 background INTEGER NOT NULL DEFAULT 0 CHECK(background IN (0,1)), interval_sec INTEGER NOT NULL DEFAULT 0 CHECK(interval_sec IN (0,21600,43200,86400,604800)),
 index_sync INTEGER NOT NULL DEFAULT 0 CHECK(index_sync IN (0,1)), bark INTEGER NOT NULL DEFAULT 0 CHECK(bark IN (0,1)),
 next_check INTEGER NOT NULL DEFAULT 0, release_digest TEXT NOT NULL DEFAULT '', pending_digest TEXT NOT NULL DEFAULT '',
 check_note TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS automation_events (
 id TEXT PRIMARY KEY, queue_id TEXT NOT NULL REFERENCES automation_queue(id), state TEXT NOT NULL, detail TEXT NOT NULL,
 created_at INTEGER NOT NULL, read_at INTEGER NOT NULL DEFAULT 0, attempt_at INTEGER NOT NULL DEFAULT 0,
 index_state TEXT NOT NULL CHECK(index_state IN ('off','pending','sending','done','review')),
 bark_state TEXT NOT NULL CHECK(bark_state IN ('off','pending','sending','done','review'))
);
CREATE INDEX IF NOT EXISTS automation_events_created ON automation_events(created_at);
CREATE INDEX IF NOT EXISTS automation_policies_due ON automation_policies(background,next_check);
