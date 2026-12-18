## Why
Users need to do work from chat without pasting text between screens or giving the model control of publishing.

## What Changes
- A known command or a reply action opens a human preview for saving a new, unscheduled Team draft.
- Reuse the existing authenticated posts API, membership checks, idempotency, and Queue rather than creating a second content store.

## Capabilities
### New Capabilities
- `assistant-actions`: exact draft preview, save and verified Queue handoff.

## Impact
No publishing, messaging, account, logo, Calendar, schema, or model provider changes. Personal remains through Compose for now.
