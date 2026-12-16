# Personal Analytics: editable Excel report (DATA-03)

**Job:** Take the exact report you reviewed into an editable spreadsheet without exporting a different account or dataset.

**Use it:** Sign into your backend in Settings, then choose your Analytics platform, account, dates, order and search. Open **Preview report → Report format → Excel → Download**. A workbook comes from the saved Personal server rows only when those rows match the preview. If the data differs, review sync in Settings or keep using local CSV/Print. Markdown and PowerPoint are still in the same chooser.

## Workbook and HTTP contract

- **Overview** shows the selected scope, dates in Karachi time, observation count and existing latest-per-group totals. Overlapping platform totals appear in the observations but are not counted twice. Reach, engagement and post counts are 7-day snapshots.
- **Observations** keeps every selected row in its reviewed order, with a frozen and filterable header. Dates remain ISO text, account/source cells are text, and ordinary metrics are real numbers. A blank cell is unrecorded; zero is numeric. Values beyond [Excel's 15-digit precision](https://support.microsoft.com/en-us/excel/excel-specifications-and-limits) appear as exact text.
- Authenticated GET `/api/analytics/export.xlsx` accepts the same Personal filters as [Markdown](QA-ANALYTICS-MARKDOWN.md#http-contract), with a required equivalent ordered SHA-256 digest. It rejects an invalid, expired, foreign, stale or empty selection without an attachment; more than 5,000 matches returns 413. It never reads a caller-specified user/workspace or refreshes a provider.
- The no-store attachment contains the [SpreadsheetML workbook, worksheets and styles](https://learn.microsoft.com/en-us/office/open-xml/spreadsheet/structure-of-a-spreadsheetml-document). Text is stored in explicit inline cells. There are no active formulas, external relationships, macros or asset parts. [JSZip 3.10.2](https://github.com/Stuk/jszip/releases/tag/v3.10.2) was already installed through the report stack and is now a direct runtime dependency under its [MIT option](https://raw.githubusercontent.com/Stuk/jszip/v3.10.2/LICENSE.markdown). No new package tree or browser bundle.

## Local verification

- `node --test backend/test/{analytics-excel,analytics-powerpoint,analytics-markdown,analytics}.test.js`: **23/23**. Four tests first reproduced the missing route on #77. Five Excel cases then passed: ownership plus filter validation, ordering and numeric type, inert labels and aggregate exclusion, 5,000/5,001 boundaries, and 16-digit fidelity.
- `CHROMIUM_PATH=<chromium> python scripts/qa_analytics_authenticated_layout.py`: **6/6** at 320/390/1440px in light and dark. Actual Settings login and SQLite sync loaded 28 synthetic observations. Excel, Markdown and PowerPoint matched the 14 selected CSV rows. An unsynced edit caused 409 with no attachment in all three formats. Keyboard and control sizing passed.
- `CHROMIUM_PATH=<chromium> python scripts/qa_analytics_print_report.py`: **3/3** at the same widths. Local CSV and actual browser PDF did not require a server. The existing 210-observation multipage case still passed.
- The actual browser-downloaded workbook opened with openpyxl. Its cell types, sheet names, freeze pane and filter parsed successfully. A numeric cell could be edited, saved in a copy and reopened; the original stayed unchanged.

The local path is built. This does not establish hosted availability, Team scope, native PDF generation, a real provider check, external delivery or links for sharing.
