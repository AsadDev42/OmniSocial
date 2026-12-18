## Why

Calendar's Next slot chose a generic platform suggestion rather than the account's saved hours, and could choose an occupied fallback. The same draft could receive a different date in Compose.

## What Changes

- Use one date and time resolver for Calendar and Compose.
- Respect allowed weekdays, weekday-specific times, and reservations for the exact account and workspace.
- If no slot is available, leave the draft unchanged and give a manual alternative.
