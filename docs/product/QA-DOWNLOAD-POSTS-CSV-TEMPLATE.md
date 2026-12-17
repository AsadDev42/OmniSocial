# A first posts CSV import

**Baseline:** r283 `27d0452`. Checked in local Chromium with a new browser at 320, 390 and 1440px. No provider requests, external accounts, or sending.

- Before: Library offered Import posts CSV and Export personal posts CSV, but the empty browser could not export a starter file.
- After: a single **Download posts CSV template** sits beside the Library posts importer. The download is static, not produced from browser records. It has recognized headers, an explicitly Draft example, no account, date, or time, and no links. The browser uses the same UTF-8 BOM/CSV cell encoding as export plus CRLF record endings. Desktop Excel was not run.
- Downloaded the real bytes in one browser context, then uploaded the same file in another fresh context. Cancel wrote nothing. Explicit import saved one unscheduled Instagram Personal draft with the literal example caption. Compose showed no account and Draft status. Queue retained that one draft after reload; re-upload identified the duplicate without saving a second row.
- The action uses the existing plain button styling without adding a second importer, changing the static HTML size or touching the design system, logo, Calendar, Team or providers.

Browser proof: `CHROMIUM_PATH=/path/to/chromium python scripts/qa_download_posts_csv_template.py`.
