## Why

A timed-out publish reserves an exact queue attempt, but the operator's positive resolution currently marks the latest Ready post as Posted even if it was edited after handoff. A real local API and scheduler fixture submits only the old caption and reproduces this false success.

## What Changes

- Persist an immutable, server-only fingerprint of the exact saved post revision when the scheduler atomically records provider handoff. Do not persist a second copy of user content or use timestamps as proof.
- Accept a positive resolution only for a single settled attempt whose receipt matches the current Ready revision. Keep ambiguous, legacy and changed holds visible, blocking new sends. Negative resolution and explicit retry remain unchanged.
- Keep the Queue UI and provider contracts unchanged. No real provider calls, automatic retransmission, scope widening or external delivery claim.

## Capabilities

### New Capabilities

- `delivery-verification`: Positive operator confirmation binds to the submitted revision.

### Modified Capabilities

## Impact

Scheduler final handoff, SQLite migration and authenticated delivery resolution. The migration attaches private receipts to existing queue rows, leaves all historical attempts intact and does not derive receipts for them. Apply with a database backup; older backend binaries cannot use the upgraded schema. No UI, branding, Calendar or delayed-reply change.
