# Personal Analytics Excel implementation plan

> For agentic workers: use Superpowers executing-plans; verify each step before moving on.

**Goal:** Download an editable workbook for the exact Personal Analytics report.

**Architecture:** Keep the same authenticated report query, owner and digest checks. Build a two-sheet SpreadsheetML zip from the matched SQLite rows and the existing latest rollup. Add it to the preview without adding another navigation destination.

**Tech Stack:** Node/Express/SQLite, pinned JSZip already required by PowerPoint, existing Studio styles and OpenSpec. **Spec:** [Excel report](../../../openspec/changes/export-analytics-excel/).

1. [x] Add a failing endpoint test using two local users and exact scoped data, then implement generation in backend/src/analytics-excel.js and wire the route in backend/src/app.js.
2. [x] Add a labelled report format selector in app.js/workspace.css. Run Settings login → Sync → Analytics → Preview → the actual downloads; compare all selected records and confirm stale preview fails.
3. [x] Open a downloaded workbook in an independent XLSX reader; check native filter, typed data and blank vs zero. Run adjacent export regressions and record local evidence only.
