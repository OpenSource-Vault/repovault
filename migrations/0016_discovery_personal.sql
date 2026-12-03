CREATE TABLE IF NOT EXISTS discovery_personal (
 kind TEXT NOT NULL CHECK(kind IN ('follow','saved','history','mark')),
 key TEXT NOT NULL, value TEXT NOT NULL, updated_at INTEGER NOT NULL,
 PRIMARY KEY(kind,key)
);
CREATE INDEX IF NOT EXISTS discovery_personal_recent ON discovery_personal(kind,updated_at DESC);
