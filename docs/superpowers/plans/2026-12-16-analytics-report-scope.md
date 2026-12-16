# Analytics: choose the report before exporting

**Problem:** selecting an account only switched the chart. The CSV silently exported other accounts and the filters were after the grid, comparison and record editor. An operator should see whose data, which observations and how much coverage the report contains before downloading it.

**Flow:** Analytics → platform, account/aggregate, period, optional search → inspect summary, follower history, dates and sources → export the matching observations or record metrics for the chosen account. Switching accounts must not silently move an edit. A manual entry is not a provider connection.

- [x] Lock this view-only change in OpenSpec. Retain the existing design tokens, keyboard actions, separate Personal data, storage keys, provider guards, CSV format, Calendar and artwork. No dependency or API changes.
- [x] Reproduce on the running app using synthetic mixed-account observations. In scripts/qa_analytics_report.py, compare the actual CSV with the selected account and visible rows, including similarly named accounts, platform totals and a stale observation.
- [x] Move controls before results in index.html. Group results by job: report and sources, records, switch/compare, manual editor. Preserve the single editor and record anchor. Apply scoped workspace.css using existing semantic tokens, native controls, wrapping layouts and a keyboard-scrollable chart.
- [x] In app.js, reuse the existing canonical keys and shared predicates, never broaden an empty selection. Show the true data origin, date and coverage. A record outside current filters stays saved but is not silently added to the report.
- [x] Retest the new report and legacy analytics scripts including reload, no-match, zero vs missing, manual capture, keyboard focus, future correction and CSV in local Chromium. Record browser widths and provider limits, not a live API verdict.
