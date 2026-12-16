## Why

On phones, a populated Calendar date opens a day-filtered Queue. The existing New post action then opens an undated Compose form. The user has to remember and enter the day again, and can also lose the context of the workspace they were planning for.

## What Changes

- Use the selected Queue day when the existing New post action was reached through an active Calendar day filter. Keep the day context descriptive to keyboard and screen-reader users.
- Reuse the Calendar's guarded date transition. Prompt before leaving an edit or changing an existing draft's date, keep its content and original workspace, and make stale or unavailable contexts stop without writing.
- Keep an unfiltered Queue, Calendar layout, brand, saved posts and backend publishing unchanged.

## Capabilities

### New Capabilities
- `planning-navigation`: Preserve the date and an eligible explicit workspace across Calendar, Queue and Compose.

## Impact

Browser planning and local Compose drafts only. No service/API calls, schema changes, provider integration, new CTA, or Calendar styling is needed. Existing Team draft saves still go through the server permission check.
