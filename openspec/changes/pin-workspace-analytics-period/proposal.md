## Why
On Analytics, choosing a new Workspace range highlights it immediately but still renders the previous range's figures while the server is responding. A reader can interpret 30-day results as 7-day results.

## What changes
Only present current figures and deltas from a report confirmed for the displayed workspace and date range. Explain that the requested range is loading when it does not have matching metrics yet. Failed reads and an older response cannot restore out-of-range values.

## Capabilities
- **New**: `workspace-analytics-display` notes the display boundary already enforced on export.

## Impact
The Workspace channel analytics display and browser acceptance fixture change. Personal manual records, saved measurements, API requests, roles, range definitions, and provider capabilities stay unchanged.
