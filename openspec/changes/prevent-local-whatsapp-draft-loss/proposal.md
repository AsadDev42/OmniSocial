## Why
Saving a WhatsApp draft used to report success on a full or blocked browser storage write. Reloading silently lost the edited text.

## What Changes
- Confirm a browser draft save only after its conversation is persisted.
- Preserve the old draft and the edited text on write failure, with a visible retry or copy path.
- Keep the queue, send, preview, hosted authorisation, and local thread storage format unchanged.

## Impact
Browser-only WhatsApp inbox reply composer and its regression test. No API, data migration, provider calls, or deployment change.
