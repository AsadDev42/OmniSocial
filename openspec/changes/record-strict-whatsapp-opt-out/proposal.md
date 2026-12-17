## Why

Before any future automatic reply runner, an exact-bound WhatsApp staging inbox needs a persistent record of explicit opt-outs. Storing an incoming STOP in chat alone is not a suppression decision.

## What Changes

- Record an account-scoped revocation for literal inbound STOP, UNSUBSCRIBE, or OPT OUT in strict mode, before inbox handling and acknowledgment.
- Reuse the inbound provider message ID as source evidence. Duplicate events never overwrite or reactivate a revocation.
- Add a PostgreSQL migration and an in-memory fixture implementation. Strict deployments require DATABASE_URL and the server's exact workspace and installation IDs. Memory is allowed only by the fixture harness.

## Impact

- Companion intake, config and repositories only. No new API, provider call, reply, live toggle, runner, or legacy Checkout behavior change.

Future activation remains blocked on checking this ledger before dispatch and reconciling suppressions explicitly when an installation is rebound. No rebind or re-consent flow is added here.
