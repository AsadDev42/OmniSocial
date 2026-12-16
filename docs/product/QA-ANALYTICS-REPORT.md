# Analytics report scope · 16 December 2026

**Before:** At 320px, selecting one Instagram account changed the follower chart. The actual CSV contained five records, not two: it also included a similar handle, an aggregate and the same handle on another platform.

**After:** From Analytics on desktop or More → Analytics on mobile, choose the platform and report subject, then the period. Search and sort are next to the export. The overview ranks up to five audiences by the latest included follower counts, with dates and sources. A selected subject shows its own history. One observation is a snapshot, not a trend. The comparison cards can open a focused report, but the table is read-only. The active selection controls matching records, the count and the file. A manual entry starts with the selected account; changing reports cannot silently redirect a started entry. No schema or provider access change.

**Reading the results:** Summary totals use the latest matching observation per subject. Overlapping platform totals are excluded from the sum, not deleted from the raw CSV. A specific aggregate remains independently selectable. The 7/30/all period selects observation dates in Karachi time, not a sum over overlapping seven-day snapshots. Older observations can provide growth context. Future corrections sit outside the download. Report filters are view state, not stored preferences. Refresh is scoped to the authorized data source, not the selected chart.

**Local verification:** Set CHROMIUM_PATH to a local Chromium executable and run each script below with Python and Playwright. Six scripts passed 16 viewport runs. No real account, messages, user data or provider credentials were used.

- scripts/qa_analytics_report.py: 320/390/1440. Actual navigation, mixed synthetic source labels, exact two-row downloaded CSV, zero vs missing, case of similarly named accounts, aggregate, stale and no results, jump to records, prefilled entry, pending draft, save and reload, order, deletion of a selected subject's final observation without widening the export, undo, signed-out refresh. No external requests.
- scripts/qa_analytics_scope.py: 390/1440. Aggregate exclusion checked before and after focusing; 49 all named, 19 specific, 100 explicit aggregate, reset to 49. Future-date correction and exports retained.
- scripts/qa_analytics_csv.py: 390/1440. Range, platform, search, blank, UTF-8, quoting, formula protection and order.
- scripts/qa_analytics_capture.py: 390/1440. Entry, retry, duplicate, edit, cancel, storage, undo and stale context.
- scripts/qa_analytics_overflow.py: 320/360/368/390/1440. Space and Enter on the focused card now test keyboard toggle instead of the removed second button in the comparison row. The row reflects focus and the native report selector resets. Long handles and large numbers stay in bounds.
- scripts/qa_overview_analytics_accounts.py: 390/1440. Overview, Analytics and CSV agree for each account.

**Outside these results:** The separate keyboard suite stops before Analytics on a pre-existing search status punctuation expectation. A temporary in-memory run accounting for that wording passed at 320/390/720/1440; the checked-in keyboard suite was not changed. No claim of a complete accessibility audit, live provider refresh, real usage numbers, hosted sync, deployed build or competitor parity.
