## Why

The companion's normalized webhook events currently omit the business account and destination number identifiers. A later scoped dispatcher cannot make an account decision from only the sender or message ID.

## What Changes

Retain optional validated business account and phone-number IDs from each original WhatsApp payload entry and change, for inbound messages and delivery status. Missing or invalid metadata stays absent and does not change whether the existing event is processed.

## Impact

- Companion webhook parser and adapter event types only.
- No new verification, routing, activation, delivery or storage behavior.
