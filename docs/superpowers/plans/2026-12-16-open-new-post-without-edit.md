# Keep New post separate from an existing edit

**Goal:** A creator moving from Overview, Queue or Calendar to a new post cannot accidentally overwrite the queued post they previously opened for editing.

**Plan:** Reproduce the three New post buttons reopening the existing edit. Add one shared action for explicit New post buttons. If an edit is open, confirm before closing it and restore the independent working draft in memory. Cancel preserves the current edit; ordinary Compose still resumes it. No database, API, save operation or layout change.

**Acceptance:** In 320px touch and 1440px desktop Chromium, use the actual routes and buttons. Confirm and cancel each handoff, preserve the queued post and independent draft on reload, and prove saving from New post creates a second record.

## Evidence

Current main 1570a7b, app local Chromium: prior behavior after editing and leaving a queued post was New post → Compose → Save changes, with no confirmation. The candidate offers Leave edit and defaults to Cancel. At 320px with touch and 1440px with keyboard, all three CTAs keep the edit on Cancel, and on confirmation they restore the standalone caption/comment without changing the two stored records. A new save then creates a separate queue record while the existing post stays intact after reload. The empty case opens an empty caption. No network/provider actions.

Recheck with `CHROMIUM_PATH=/path/to/chromium python scripts/qa_new_post_handoff.py`.
