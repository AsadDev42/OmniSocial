## Why
Three full copies of the feed preview mixed social accounts, potentially mixing brands with different feeds. Calendar already owns schedule changes and is the right home for a read-only projection.

## What Changes
- Keep one grid in Calendar, linked from Compose and Queue.
- Render one platform and handle from one workspace at a time, prefer the exact Composer recipient on handoff, and omit Instagram Stories.
- Use the primary image for a Carousel, show saved dates and unambiguous chronological order across time zones, and use existing post view/edit paths.

## Impact
- No database/API/MCP schema changes, provider calls, auto-posting or schedule changes.
- Calendar week/month grid and design tokens are unchanged. Direct drag-to-reschedule in the feed preview remains out of scope; existing Calendar scheduling stays available.
