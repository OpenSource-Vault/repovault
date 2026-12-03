# 2.0 queue hotfix
- Safe skip still requires positive evidence. Explicit detach of an unlocked blocked task keeps its state, request and attempts, and releases the serial head.
- Delete task is a logical deletion: hide from task list, stop its automation policy, retain backups, batch totals, events and dispatch budget. No remote workflow cancellation. Active locks must be reconciled before deletion.
- Deleted rows with an existing job ID or ambiguous target phase continue to reserve that resource until manually reconciled; unrelated resources are not blocked. Clean deleted rows can be re-enqueued.
- Before deploying this change, apply migration 0018_queue_delete.sql with Wrangler D1 migrations. Verify typecheck, backend tests and browser tests. Keep existing Worker routing and credentials unchanged.
