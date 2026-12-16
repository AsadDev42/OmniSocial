# Personal Analytics: editable PowerPoint export (DATA-03)

**Before:** Analytics offered a local CSV and Print/Save as PDF, and a signed-in Markdown attachment. It could not return editable slides.

**Use it:** Sign into your backend in Settings. Open Analytics, filter by platform, account, period, search and order, then use **Preview report → Report format → PowerPoint → Download**. The saved Personal server records must match the preview exactly. If unsynced records differ, reconcile them in Settings or use local Print and CSV. A presentation supports 240 observations; narrow the selection for a larger report. Files are not emailed, shared or scheduled.

The overview shows each reporting group's latest matching observation. It excludes an aggregate platform row when its named accounts are represented, without removing that aggregate from the detailed tables. Reach, engagement and posts remain seven-day snapshots. Each observation has its date, order, account, source and metrics; a dash is different from zero.

## API contract

- Authenticated GET `/api/analytics/export.pptx` uses the same Personal SQLite query and [filters](QA-ANALYTICS-MARKDOWN.md#http-contract) as Markdown. The server derives ownership from the bearer session; no user or workspace ID is accepted. The exact lowercase SHA-256 digest is required.
- Success is a no-store PowerPoint OOXML attachment with editable text and tables. No external image, link relationship, macro or embedded executable is generated. No provider is contacted.
- Invalid filter or digest format: 400; expired or absent session: 401; no matching records: 404; snapshot mismatch: 409; more than 240 observations: 413; server rendering limit reached: 503 with Retry-After. No report is silently truncated.
- Uses [PptxGenJS 4.0.1](https://github.com/gitbrent/PptxGenJS/releases/tag/v4.0.1) ([MIT](https://github.com/gitbrent/PptxGenJS/blob/v4.0.1/LICENSE)), pinned in backend/package-lock.json. The dev test reads generated packages with [JSZip 3.10.2](https://github.com/Stuk/jszip/releases/tag/v3.10.2). The browser does not fetch or execute a third-party script. No schema migration.
- Old backends without this route cannot return a deck. Local CSV and Print are unaffected. This deck is not a branded report builder, Team report or scheduled delivery. [Excel](QA-ANALYTICS-EXCEL.md) is a separate format in the same preview.

## Repeatable local checks

- `node --test backend/test/analytics-powerpoint.test.js backend/test/analytics-markdown.test.js backend/test/analytics.test.js`: signed-in developer demo uses the real API and SQLite with two distinct fictional owners. Raw ordered deck cells, pagination, ZIP integrity, no active content, boundary failures and neighboring export contracts are checked.
- `python scripts/qa_analytics_authenticated_layout.py` with Playwright and CHROMIUM_PATH: Settings login and sync 28 synthetic observations, choose an exact account and download 14 matching observations in CSV, Markdown and PowerPoint, then verify a stale local edit cannot download from the server.
- `python scripts/qa_analytics_print_report.py`: exercise local CSV and native print while signed out; no server export action appears.

## Local verification (Dec 16, 2026)

- Four initial route tests found the missing route (HTTP 405). With the implementation, five PowerPoint cases passed, including a long-platform pagination case. Combined with existing Analytics and Markdown tests: **18/18**. No provider requests.
- At 320px in both themes, Chromium signed in through Settings, loaded 28 synthetic observations, downloaded 14 matching rows in CSV, Markdown and PowerPoint, and refused both authenticated formats with HTTP 409 after a local edit. The preview returned keyboard focus and used 44px download controls.
- LibreOffice Impress opened and rendered the four slides of a synthetic stress deck. Reviewed all four slides, including a 120-character account name, source column, zero, missing values and page footers. This is not a test in Microsoft PowerPoint.
- The signed-out journey still exported local CSV and actual browser PDF at 320px dark and 390px light, with neither server download action showing.
- No hosted backend, real social account, live analytics source, sharing or outbound delivery was verified by this work.
