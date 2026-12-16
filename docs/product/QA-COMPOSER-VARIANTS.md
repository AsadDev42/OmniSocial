# Composer caption and destination regression

15 December 2026. Local browser regression at 390 and 1440 CSS px.

- Replaced a stale test selector for the retired platform chips. The test now uses the visible Platform select.
- Verified that changing only Preview does not change the primary delivery account or queued caption. The X URL remains intact at its weighted length through draft reload, Queue, clipboard and Edit. An empty X variant uses the main caption.
- LinkedIn Page retains its own caption across edit, cancel, save and clipboard. Older posts with no Page variant continue to inherit their explicitly stored LinkedIn Profile variant.
- New coverage: choose the exact Threads account, enter a dynamic Threads-specific caption, verify the preview, reload the draft, then verify the queued child and re-open it in Edit.
- Cross-post checks still exclude unavailable or over-limit targets with a reason, reject duplicate destination/time, preserve recipients when storage fails, and never record a side destination as Posted alongside the manually confirmed primary.
- These runs verify browser storage and local handoffs, not any provider integration. Fixtures contain no real customers or queued delivery.
