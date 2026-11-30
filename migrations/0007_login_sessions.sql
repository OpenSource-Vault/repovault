CREATE TABLE IF NOT EXISTS login_sessions (
 token_hash TEXT PRIMARY KEY,
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 duration_days INTEGER NOT NULL CHECK(duration_days BETWEEN 0 AND 90)
);
CREATE INDEX IF NOT EXISTS login_sessions_expiry ON login_sessions(expires_at);
