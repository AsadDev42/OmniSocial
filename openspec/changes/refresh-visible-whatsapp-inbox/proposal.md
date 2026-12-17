## Why

New workspace messages are invisible until a manual refresh, and the existing full reload can replace unsaved text. Visible signed-in operators should see new messages without a full inbox reload.

## What Changes

- Refresh visible, successfully opened workspace inboxes and selected loaded threads with existing authenticated GET endpoints.
- Preserve drafts, selection, filters and scroll while applying only current results. Pause in local mode, hidden tabs, or after access is lost; retry transient failures with a bounded delay.

## Impact

- Affected specs: whatsapp-inbox
- Affected code: app.js and whatsapp-inbox.js
- No new write endpoint, pagination, account connection, provider verification, or background job.
