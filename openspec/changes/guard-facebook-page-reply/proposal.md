# Add guarded Facebook Page reply backend

## Why
The connected Inbox can read a verified Page's messages but has no verified reply path. Implement the backend boundary without claiming delivery or turning on the feature in production.

## What changes
- Add one default-off, scoped, explicit text reply endpoint and durable duplicate protection.
- Keep native Instagram, WhatsApp, manual Inbox, brand assets and the design system unchanged.

## Impact
- Affected specs: facebook-page-reply
- Affected code: Meta Inbox backend, SQLite migration, and local fixture tests.
