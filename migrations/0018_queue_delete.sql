-- Preserve audit rows and unknown remote operation claims while hiding deleted tasks.
ALTER TABLE automation_queue ADD COLUMN deleted_at INTEGER NOT NULL DEFAULT 0 CHECK(deleted_at>=0);
DROP INDEX automation_one_active;
CREATE UNIQUE INDEX automation_one_active ON automation_queue(resource_id) WHERE state<>'completed' AND (deleted_at=0 OR job_id<>'' OR phase='target');
