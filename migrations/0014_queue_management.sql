-- Additive migration. Apply before deploying v1.2.2.
ALTER TABLE automation_queue ADD COLUMN serial_rank INTEGER NOT NULL DEFAULT 0 CHECK(serial_rank>=0);
ALTER TABLE automation_queue ADD COLUMN skipped INTEGER NOT NULL DEFAULT 0 CHECK(skipped IN (0,1));
ALTER TABLE automation_queue ADD COLUMN batch_id TEXT NOT NULL DEFAULT '';
ALTER TABLE automation_queue ADD COLUMN batch_result TEXT NOT NULL DEFAULT '' CHECK(batch_result IN ('','completed','skipped'));
CREATE INDEX IF NOT EXISTS automation_queue_batch ON automation_queue(batch_id,batch_result);
