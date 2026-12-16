## Why
Calendar can overwrite a newer Personal Queue caption if a date is dropped or undone from a stale tab. The elapsed-time confirmation currently checks only that the old card is still the same in memory.

## What changes
- Check the saved Personal Queue immediately before writing a dragged date and before Undo.
- Refuse a stale or unreadable write and reuse the queue’s reload/retry message.
- Preserve Month and Week layout, mobile tap-to-edit, post date/time rules, scope, and status. No provider, API, or database changes.
