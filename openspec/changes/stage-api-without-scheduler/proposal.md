## Why

The production entry point starts the background scheduler and renewal worker immediately. While checking an ABI or database migration on an isolated backup, the deploy operator needs to exercise the same API without draining or modifying imported scheduling state.

## What Changes

- Accept an explicit `OMNI_SCHEDULER_MODE=off` for API-only rehearsal and expose that mode at health.
- Keep existing startup behavior by default. Reject unknown modes at startup before opening the database.
- Verify both modes with the production entry point against a disposable SQLite file, and verify that active mode can recover the persisted Ready item as a manual fallback without sending anything.

## Scope

No schema, secret, CORS, authorization, publishing provider, or UI change. This is not a read-only mode and does not disable explicit authenticated integration requests. Never use live secrets, clients, or queue data in the rehearsal.
