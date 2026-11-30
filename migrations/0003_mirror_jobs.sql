CREATE TABLE mirror_jobs (
 id TEXT PRIMARY KEY,
 resource_id INTEGER NOT NULL REFERENCES resources(id),
 source TEXT NOT NULL,
 target TEXT NOT NULL,
 publish INTEGER NOT NULL CHECK(publish IN (0,1)),
 state TEXT NOT NULL CHECK(state IN ('dispatching','submitted','unknown','rejected','completed')),
 run_id INTEGER,
 conclusion TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX mirror_one_active ON mirror_jobs(resource_id) WHERE state IN ('dispatching','submitted','unknown');
CREATE INDEX mirror_recent ON mirror_jobs(created_at);
