## Why
A reviewer can approve an unseen caption or schedule if a teammate edits the post while the Queue confirmation is open.

## What changes
- Supply the Team review shown in Queue with a server version, and require that exact version for Approve and Request changes.
- Verify the version and authorization inside the decision transaction. Reject stale or older versionless clients without changing posts or recording an approval.
- Keep the existing public client-review binding, provider boundary, and role checks. No database migration.
