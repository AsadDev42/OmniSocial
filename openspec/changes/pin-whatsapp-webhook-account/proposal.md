## Why

A valid app signature does not prove which WhatsApp business account and number a webhook concerns. Isolated account-bound intake needs to reject other or unscoped events before reading or updating the inbox.

## What Changes

- Add default-off, environment-only strict WhatsApp webhook binding for isolated staging.
- Require a signed raw envelope whose entire batch matches the configured business account and destination number. Reject a mismatched or incomplete batch without recording it.
- Pin boot-time credentials in strict mode and persist authorized messages/statuses without invoking Checkout or AI.

## Impact

- Companion config, runtime WhatsApp settings, and webhook/inbox intake only.
- No rule, provider call, public deployment, or change to non-strict processing.
