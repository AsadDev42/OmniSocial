## Context
The Notifications menu holds local generated items. The row ID and saved brand already belong to the record, but the current navigation uses only the section and a filter.

## Goals / Non-Goals
One row, one destination. Preserve the existing aggregate View due and other notification routes. No new controls or loading route.

## Decisions
Use the exact existing selection helper so an alert refuses to open a missing or changed record. The full saved label distinguishes similar brands; current title text already wraps. Restore focus to the menu trigger if the handoff is rejected.

## Risks / Trade-offs
Long labels increase item height. They already wrap in the existing scrollable menu. Do not fall back to a fuzzy match if old records no longer match. Rollback is the previous client; no migration.
