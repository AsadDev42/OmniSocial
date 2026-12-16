# Personal Analytics: Markdown export (DATA-03)

**Before:** The browser could export CSV and preview a printable report. The backend already supported scoped CSV, but could not provide a Markdown attachment tied to the preview.

**Use it:** Sign in to your own backend in Settings. Review the browser's Personal data ownership and sync records deliberately. In Analytics, select your scope, period, search and sort. In **Preview report**, select **Markdown** under **Report format** and choose **Download**. The server must hold the same ordered observations. The browser does not upload unsynced records, resync, or refresh provider metrics on download.

The server action needs a secure browser context with Web Crypto (HTTPS or loopback). The existing Print and CSV actions work locally. If the server copy differs, the operator can still print the reviewed copy or reconcile it in Settings. The button is not a delivery, scheduling or sharing service.

## HTTP contract

- Authenticated GET `/api/analytics/export.md`. Example: `?platform=Instagram&account=Studio&from=2024-02-28&to=2024-02-29&sort=reach`. Use the normal bearer header, never a token in the URL.
- Reads Personal SQLite stats for the authenticated user, not a workspace. Neither a user ID nor a workspace ID is accepted. One value per filter. Share the CSV account matching and search rules: account is exact after case, NFC and leading-at normalization; an explicit empty account means a platform total; omission includes all. Use platform together with account to select a single channel.
- Use inclusive YYYY-MM-DD calendar dates or a days filter, not both. The existing Karachi date ceiling excludes future observations; stored days are not converted to local instants. Optional `q` searches the saved subject, dates and sources. Sort is `new` (default), `followers` or `reach`. Maximum 5,000 matching observations; no silent truncation.
- The UI always supplies `snapshot`, lowercase SHA-256 hex over the UTF-8 compact JSON array of ordered tuples `[date,platform,account,followers,reach,engagement,posts_count,source]`. Only this digest and the filters are sent; the metrics themselves remain out of the URL. Empty account is an empty string. Missing numeric observations remain null, distinct from zero. Direct API clients may omit the digest to request the current stored rows without preview matching.
- Success: attachment `omnisocial-analytics.md` as UTF-8 Markdown, no-store. Invalid scope: 400; missing session: 401; no observations: 404; preview mismatch: 409; over the cap: 413. Mismatches do not return an attachment.
- The summary uses each reporting group's latest matching observation; overlapping platform totals are excluded from the summary, not from the raw table. Reach, engagement and post counts are seven-day snapshots. A source is a saved label, not confirmation of live provider access. Account and search text cannot create links, images or HTML in the Markdown structure.

## Repeatable checks

- `node --test backend/test/analytics-markdown.test.js backend/test/analytics.test.js` checks the new endpoint and existing Analytics paths. The new tests run two synthetic registrations and stored records on a loopback Express server with in-memory SQLite, including leap-day bounds, platform totals, stale digests and CSV compatibility.
- `python scripts/qa_analytics_authenticated_layout.py` uses real Settings login and download from a local SQLite fixture. Compare the Markdown observations against the same 14-row CSV out of 28 records, then edit a local observation and require HTTP 409 with no download. The fixture seeds synthetic connection status, not an actual social login.
- `python scripts/qa_analytics_print_report.py` checks signed-out local CSV and PDF without a server action. Both scripts use Playwright and CHROMIUM_PATH; the print check also needs pdftotext.

The local Personal route does not establish a hosted backend, Team analytics, live provider metrics, scheduled email, share links, PPTX or XLSX.

## Local evidence (2026-12-16)

- Four new endpoint cases and nine existing Analytics cases passed. These are synthetic checks, not provider verification.
- All six signed-in Chromium cases passed (320, 390 and 1440px, light and dark). The server sent the expected 14 records from a set of 28; an unsynced browser edit received 409 without a file.
- Signed-out CSV and actual Chromium PDF checks passed at 320, 390 and 1440px, including the 210-observation multipage case. The first 5.5s navigation timed out under load; the retry allowed 45s for browser operations without changing assertions. These are not load-time results.
