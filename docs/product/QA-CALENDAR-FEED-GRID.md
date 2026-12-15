# Calendar feed preview

Before: Compose, Queue and Calendar each rendered the full grid; posts from different accounts could appear as one feed. After: Calendar owns the feature and adjacent screens take you there without modifying the draft or schedule.

Browser acceptance: `CHROMIUM_PATH=/path/to/chromium python scripts/qa_calendar_feed_grid.py`. Desktop and mobile fixtures separate two Instagram brands and a TikTok account with the same handle, exclude Stories and unspecific recipients, check actual cross-time-zone order and Carousel cover, preserve keyboard focus, open a recorded post read-only, and reopen the correct draft. The original unsaved draft returns after cancelling an edit and survives a reload. No posts are sent or changed.

Scope and limits: read-only local projection of app records, not provider feed retrieval or direct grid drag-to-reschedule. Calendar week/month scheduling remains the canonical date-editing flow. Workspace filtering shares the app's existing data source and permissions. Live hosted provider delivery is not verified here.

Personal acceptance passed at 320, 390, and 1440px. An adjacent Calendar Week check uses real loopback Express/SQLite post and workspace data at 390 and 1440px; only the provider connection gate is synthesized. Switching Team → Personal with the same handle isolates the corresponding cards. The original desktop drag/undo and exact-date history confirmation remain covered by the same script. The adjacent Carousel original-download/reload script and 468 backend tests passed.
