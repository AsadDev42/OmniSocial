## Why
A workspace operator can isolate a channel in Queue but cannot stop its scheduled publishing without disconnecting it. Disconnection is not a pause and reconnecting must not silently forward overdue work.

## What Changes
- Add one reversible scheduling control for each eligible signed-in BulkPublish connection, under Accounts → Connection details. Reuse the existing controls and confirmation dialog. Show the reason in Queue on the exact server post.
- Require the active owner's or admin's decision, durable per-connection state and a revision check. Hold overdue slots across a resume until individually rescheduled. Preserve credentials, approval, timezone, draft order, and manual publishing.
- Exercise both accounts through the real local API, SQLite, scheduler and synthetic provider only. No hosted deploy, outbound send, or external provider authorization is implied.
