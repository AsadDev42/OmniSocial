## Why

The Queue chrome makes view navigation, status, and every filter look like separate cards. At common tablet widths platform controls truncate even with space to wrap, and the empty list repeats the primary action.

## What Changes

- Use a quieter line-based hierarchy for Queue navigation and status.
- Let native filters wrap at readable widths; keep search and focus distinct.
- Point the empty state to the canonical New post action.
- Preserve Calendar, account scope, saved queue states, API, storage, and approved design primitives.

## Impact

Queue styling and empty markup only; no API, schema, routing, or permission change.
