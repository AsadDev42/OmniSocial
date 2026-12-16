# Client-ready Analytics report

**Before:** Analytics showed a scoped chart and exported raw CSV. An operator still had to open a spreadsheet and hand-format a report to share.

**Now:** Analytics → choose platform, report subject, period, search and sort → **Preview report** → **Print / Save as PDF**. The destination picker is the browser's own. There is no hosted PDF service, link, email, delivery or automatic refresh.

## Decisions

- Print the same set and order as the matching CSV, not the comparison cards or just the on-screen history limit. The printed document names the account or aggregate, the range and timezone, any active search, the record count and the dates and sources of the individual observations.
- Use the workspace's existing latest-record formula for the four summary metrics. Exclude a platform total only when it overlaps named accounts in the summary. Keep its exact raw observation in both exports. A dash marks missing data; written zero stays zero. The seven-day snapshot metrics are not a sum over the whole filter period.
- Show source coverage, not a live-data claim. A provider-labelled row is a previously saved observation. Preview is local, permits review before printing, and clears the print copy when dismissed.
- [Hootsuite's export guide](https://help.hootsuite.com/s/article/export-analytics-report) shows choosing date range and account context before exporting. [Metricool's report guide](https://help.metricool.com/how-to-generate-reports-szc5k) treats a PDF as a distinct deliverable with an explicit reporting period. We used those patterns without adding their plan gates, email scheduling, template editors or period-comparison claims.

## Browser verification

Run `CHROMIUM_PATH=/tmp/chromium python scripts/qa_analytics_print_report.py` with Playwright and Poppler's `pdftotext`. The test enters Analytics from mobile and desktop navigation, opens the dialog by keyboard, exercises the print action, writes an actual Chromium PDF and extracts its text. It checks raw lines against a real CSV download, manual and provider fixture labels, mutually exclusive accounts, aggregate totals, no-match state, width, Esc, focus return and absence of external traffic. The long-history case verifies a multipage PDF retains record 210 beyond the screen's 200-row history cap.

No live provider, actual client, email, hosted backend, physical printer or Safari print dialog is part of this check. This fills the native printable-report portion of DATA-01; scheduled reports, reusable client templates, PPTX and live provider reports are not included.
