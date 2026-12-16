## Why

Outreach REST callers can create and read a Personal record but the server compares a one-field date correction with its own previous copies of that date. It also records a newly selected follow-up on the initial message date when no event date is sent.

## What Changes

- Before validating the chronology of a Personal Outreach update, keep the initial and active event dates consistent with their saved history entries.
- Retain existing event dates when returning to a recorded status. Use the current Karachi date for a newly recorded status without an explicit date. Reject conflicting input or impossible chronology.
- Keep create/idempotent retry, opt-outs, Personal ownership, complete snapshot imports, and existing response shapes unchanged.

## Capabilities

### New Capabilities
- `outreach-api-dates`: Maintain a consistent event history when updating an outreach record through REST.

## Impact

Existing authenticated `PUT /api/outreach/:id` only. No UI, schema, deployment, scheduler, email, or provider change.
