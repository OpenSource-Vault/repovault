-- Additive, idempotent: no changes to existing resources or job records.
CREATE TABLE IF NOT EXISTS library_preferences (
  kind TEXT NOT NULL CHECK(kind IN ('category','tag','pin')),
  name TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY(kind,name)
);
