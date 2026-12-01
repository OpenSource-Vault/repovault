ALTER TABLE automation_policies ADD COLUMN release_priority INTEGER NOT NULL DEFAULT 0 CHECK(release_priority IN (0,1));
