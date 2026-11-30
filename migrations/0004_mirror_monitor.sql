CREATE TABLE IF NOT EXISTS mirror_monitor (
 resource_id INTEGER PRIMARY KEY REFERENCES resources(id),
 mode TEXT NOT NULL DEFAULT 'off' CHECK(mode IN ('off','check','sync')),
 revision INTEGER NOT NULL DEFAULT 0,
 checked_at INTEGER NOT NULL DEFAULT 0,
 state TEXT NOT NULL DEFAULT 'unchecked',
 detail TEXT NOT NULL DEFAULT '',
 last_attempt TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS mirror_monitor_due ON mirror_monitor(mode,checked_at);
