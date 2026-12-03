-- Private knowledge is isolated from existing business snapshots and backup tasks.
CREATE TABLE IF NOT EXISTS knowledge_revisions (
 id TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision BETWEEN 1 AND 30),
 title TEXT NOT NULL, body TEXT NOT NULL, resource_url TEXT NOT NULL DEFAULT '',
 kind TEXT NOT NULL CHECK(kind IN ('note','guide','usage','release','ai')),
 state TEXT NOT NULL CHECK(state IN ('unread','reading','done','archived')),
 favorite INTEGER NOT NULL CHECK(favorite IN (0,1)),
 related TEXT NOT NULL DEFAULT '[]', updated_at TEXT NOT NULL,
 PRIMARY KEY(id,revision)
);
CREATE INDEX IF NOT EXISTS knowledge_recent ON knowledge_revisions(updated_at DESC);
CREATE TABLE IF NOT EXISTS knowledge_ai_budget (
 day TEXT PRIMARY KEY, calls INTEGER NOT NULL CHECK(calls BETWEEN 1 AND 3)
);
