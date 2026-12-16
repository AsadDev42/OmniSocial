## Context

The same first-message date is stored as `date` and `status_dates.sent`; the active event date is stored as `status_date` and under its status in `status_dates`. When the active status is Sent, all three representations refer to the same event. These are mirrors for list, due-date, and sync consumers rather than independently editable values.

## Decisions

- In REST partial updates, compare explicitly provided representations of the same event, not their stale copies in the database. Propagate consistent corrected values to their mirrors; omit unrelated rows and events from the change.
- An explicit history object keeps its existing replacement semantics. A partial edit that omits history keeps the saved history. An omitted active date uses that status's previous event date, or Karachi today when no event for that new status is saved.
- Keep existing chronology, future-date, validation, and opt-out checks on the normalized record before updating SQLite. Do not change the schema, roles, paths, response shapes, brand, or browser controls. This is an API-only correction, so no new UI tokens or components are needed.
