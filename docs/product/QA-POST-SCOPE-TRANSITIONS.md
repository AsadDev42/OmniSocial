# Personal post scope changes

Base: `3d8505d` (#41). Local Chromium against actual Express/SQLite, a disposable owner account, and a synthetic channel record. No external provider calls or publishing.

- Before: moving a post either way in Composer or refreshing the same two server-side moves overwrote a different Personal caption that had just been saved in another tab. The two Composer paths also restored the unrelated post's removed local assignment.
- After: changes target the one affected browser record and assignment using the currently stored snapshot. The independent Personal caption, assignment and Composer draft are preserved; the server's post scope is verified directly in SQLite. The cases include a record with nonzero results.
- Eight browser cases at 390px passed: four move paths; unrelated edit while a real PUT response was held; exact-target changes before a request and after a real POST; and quota failure after server success. The pre-request conflict made zero writes. The post-request conflict preserved input and did not send a duplicate. After quota recovery, retry cached the original server result without making a second PUT.
- Adjacent browser passes: Team-only saves/refreshes and normal scope changes (7), Personal queue conflicts (3), CSV handoff (3), Carousel originals (2), and workspace drafts on loopback (2, with Manual entry and a synthetic channel fixture). JavaScript syntax and strict OpenSpec passed.

The cache checks are optimistic, not an atomic browser-wide lock. Cache-only recovery is available in the open tab; before discarding that form after server success, review the actual server record instead of resubmitting the move from an older browser copy.
