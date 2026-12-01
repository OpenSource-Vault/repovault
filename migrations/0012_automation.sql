CREATE TABLE IF NOT EXISTS automation_queue (
 id TEXT PRIMARY KEY, resource_id INTEGER NOT NULL REFERENCES resources(id), source TEXT NOT NULL, target TEXT NOT NULL,
 strategy TEXT NOT NULL CHECK(strategy IN ('code','latest','full','once')),
 retry_limit INTEGER NOT NULL CHECK(retry_limit BETWEEN 0 AND 2),
 phase TEXT NOT NULL CHECK(phase IN ('validate','target','mirror','catalog','archive','done')),
 state TEXT NOT NULL CHECK(state IN ('ready','waiting','retry','blocked','completed','paused')),
 job_id TEXT NOT NULL DEFAULT '', release_id INTEGER NOT NULL DEFAULT 0,
 retries INTEGER NOT NULL DEFAULT 0, next_at INTEGER NOT NULL DEFAULT 0,
 lock_id TEXT NOT NULL DEFAULT '', locked_at INTEGER NOT NULL DEFAULT 0,
 detail TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS automation_one_active ON automation_queue(resource_id) WHERE state<>'completed';
CREATE INDEX IF NOT EXISTS automation_queue_state ON automation_queue(state,next_at);
CREATE TABLE IF NOT EXISTS automation_attempts (
 job_id TEXT PRIMARY KEY, queue_id TEXT NOT NULL REFERENCES automation_queue(id), created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS automation_attempt_time ON automation_attempts(created_at);
