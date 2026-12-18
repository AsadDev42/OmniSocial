# Sites & Funnels: preserve drafts at browser limits

**Before:** attempting to create website 101 wrote a new collection even though the oldest project would disappear on the next load. Page and visual-block creation likewise did not enforce the limits applied by the reader.

**Now:** creation uses the same limits as reload (100 projects, 30 pages or steps per project, 60 visual blocks per page or variant). The editor keeps the current selection, leaves saved content untouched, and explains what to do next. Refreshing an existing Link in Bio does not need a project slot.

**Evidence:** the same Playwright flow failed before the fix on the 101st website storage assertion. At 320, 390 and 1440px afterward, website/funnel/bio overflow, page/block overflow, byte-for-byte draft preservation, selection after reload, and updating an existing bio at capacity all passed with fictional data and no provider/API writes. Run `CHROMIUM_PATH=/path/to/chromium python scripts/qa_site_capacity.py`.

This covers local capacity, not recovery of records already evicted by older releases, cross-tab edit protection, hosted website publishing, or full chunk 27 acceptance.
