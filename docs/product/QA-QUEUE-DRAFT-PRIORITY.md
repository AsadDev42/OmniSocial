# Queue draft priority

**Before:** The Queue already filtered by exact account, but putting a lower draft ahead of its peers required manual sort and repeated one-step moves.

**Now:** In Queue, select one Personal account in Filters, open a lower local draft's More menu, and choose **Move draft to front**. The list switches to Manual order. Undo returns the old positions. Reopen the same account and Manual order after reload to see the saved order.

This is planning order, not publishing priority. Other accounts, networks, Ready posts, Posted posts, synced posts and Team posts are not eligible. No dates or statuses are assigned, no scheduler or API is changed, and no content is delivered.

## Evidence

- **Product QA, browser at 320 and 390px:** moved a third draft ahead of its two peers, preserved the caption, first comment, variant, media link, dates, time zone and statuses, checked another network and the unassigned account, undid the move and reopened the saved manual order after reload. The fixtures use equal legacy order values at the upper bound. No app API or outside requests.
- **Technical QA:** JavaScript syntax, strict OpenSpec and staged diff check. Body fits both checked widths; focus returns to the moved draft menu.
- **Still to verify in this pass:** the desktop navigation attempt timed out while the document was loading; desktop keyboard, signed-in Team and owner isolation, and stale/full-storage cases have fixtures but are not counted as passed here. This feature does not require live provider credentials or a hosted deployment to exercise its browser-local behavior.

Reproduce with Playwright and a local Chromium installation:

    CHROMIUM_PATH=/path/to/chromium python scripts/qa_queue_priority.py

Set QA_PRIORITY_CASE to local, conflict or team to run that lane alone. QA_PRIORITY_WIDTH narrows the local lane to one viewport.

## Remaining scope
Live publishing priority and automatic refill are separate. Do not represent the draft reorder as full Buffer scheduling parity. A future scheduling flow must explicitly account for fixed slots, pauses, approval and existing delivery attempts.
