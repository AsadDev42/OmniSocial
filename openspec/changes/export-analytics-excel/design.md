## One report, one permission boundary

GET /api/analytics/export.xlsx accepts the same scope as the other server reports and requires the lowercase SHA-256 digest of the displayed ordered rows. The authenticated Personal user is the only source identifier. Recheck current browser owner, session and storage revision before and after a download. A stale, empty, unauthorized or oversized selection never receives a file. Cap at 5,000 matched observations without truncation and share the existing per-process limit for binary report rendering.

## Workbook

- Overview contains the exact scope, dates in Karachi time, source caveat, observation count and common latest-metric rollup. Overlapping platform totals remain in Observations but not the summary.
- Observations keeps reviewed order and a per-row source, with a frozen header, filters and readable columns. Integers are numeric cells, unrecorded values are blank, zero is a number, and stored calendar dates are ISO text to avoid timezone/locale conversion.
- Use the existing pinned JSZip 3.10.2 under the MIT option. Only the required SpreadsheetML workbook, worksheet, relationships and styling parts are generated. No formulas, external links, client assets, macros, other attachments or hosting service. User text is always explicitly typed as inert inline text.
- Use one labelled native format selector and one download action, so three boxed buttons are not crammed into the preview. Keep existing Studio styles, Print/CSV, close/keyboard behavior and no horizontal overflow. No layout or theme changes outside this dialog.
