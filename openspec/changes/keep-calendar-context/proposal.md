## Why

Switching a future Month view to Week jumps back to the current period. In addition, a Calendar confirmation can survive browser Back and apply its date change after the user has left.

## What Changes

- Month and Week share one viewed date. Today returns to the current Karachi date.
- Pending date confirmations stay bound to the original Calendar visit, period and workspace filter. They never acquire a new authorization just because the user returns to Calendar.
- Navigation, scopes and storage protections remain in place. Layout and backend do not change.

## Capabilities

### Modified Capabilities
- `planning-navigation`: Keep Calendar navigation and date action context current.

## Impact

Calendar and the guarded Compose date handoff only. No calendar CSS/markup, database migration, production configuration or provider integration.
