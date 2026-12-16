## Decisions
Personal scheduling resolves a channel across its owner's workspaces. Team scheduling resolves only inside its own workspace. A hold follows that same scope, network and exact normalized handle, not a substring. A paused candidate cannot cause a fallback to a different identity. An additive SQLite policy lives separately from credentials and persists across restart. Reauthorizing a connection invalidates stale confirmations without lifting a pause.

Reserve one home for the action, Connections. Display a plain-text reason on Ready queue rows and use their existing Edit route for rescheduling. Keep delivery verification holds distinct. Only the scheduler should dispatch; pausing does not revoke already submitted requests, change the service provider's own queue or freeze edits. A late change before final handoff must stop delivery. Unpausing explicitly preserves every due or overdue slot through the server's current minute. Use the scheduler's clock conversion rather than browser wall time.

## Boundaries
No new runtime dependency, provider request type, browser-only scheduler, duplicate controls, logo, layout or Calendar changes. Back up SQLite before upgrading and deploy the scheduler and API together. Older workers must not run against the migrated store.

A matching Personal hold survives disconnect, refresh failure and provider changes. Reconnect the exact BulkPublish connection to resume before retirement. Deletion or ownership transfer keeps affected old Personal slots held, even if another workspace offers the same channel. Use Edit to choose a new future time. Team scheduling remains scoped to its own workspace.
