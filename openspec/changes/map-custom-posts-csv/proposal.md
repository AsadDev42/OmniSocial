## Why
Posts CSV users can now start from a template, but existing CSV files with different headings require opening a spreadsheet just to rename columns or lose optional data.

## What changes
At the existing Posts CSV import, show a mapping step only when the file is missing a required recognized Platform or Caption heading. Require an explicit destination platform and caption mapping, offer account, date, time and timezone, and then hand the same physical rows to the existing draft review.

## Capabilities
- **New:** `posts-csv-column-mapping` for caller-selected sources in Posts CSV review.

## Impact
Browser-local Posts CSV header selection only. Canonical and recognized-alias files keep their direct review. No Team, Google Sheets, other import formats, provider or scheduled publishing changes.
