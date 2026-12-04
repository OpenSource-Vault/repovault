-- Existing tasks remain private. Public is an explicit per-task selection.
ALTER TABLE automation_queue ADD COLUMN target_visibility TEXT NOT NULL DEFAULT 'private' CHECK(target_visibility IN ('private','public'));
