# Personal Analytics PowerPoint implementation plan

> For agentic workers: use Superpowers executing-plans or subagent-driven-development. Verify one slice before starting the next.

**Goal:** A creator can export the exact Personal Analytics preview into editable slides from the existing report dialog.

**Architecture:** Share the Personal SQLite query, snapshot check, and latest metric calculation with the Markdown route. The only new renderer consumes these matched rows and writes a native OOXML buffer. Browser local CSV and Print do not depend on the server.

**Tech Stack:** Existing app.js controls, Express/SQLite, pinned PptxGenJS, OpenSpec, Node test runner, Playwright. **Spec:** [PowerPoint export](../../../openspec/changes/export-analytics-powerpoint/).

## Constraints and checks

- Protect other accounts, users and Team data. Never send records to a provider. Explicit account/date/ordering and provenance are checked in the exported file, not just HTTP status.
- Keep existing theme, logo, Calendar, CSV and Markdown behavior. UI/UX Pro Max: keyboard order, 44px targets, responsive wrapping, no redundant action outside the preview.
- More than 240 rows: show a limit with a way to narrow the scope. Stale server records or a new browser session: no file. No implied delivered reports.

## Execution

- [x] Add failing loopback tests in backend/test/analytics-powerpoint.test.js; implement route and renderer; test with extracted ordered cells/metrics and no external links.
- [x] Add the action in app.js; exercise the real interface with scripts/qa_analytics_authenticated_layout.py, including a server data change and same-dialog neighbor formats.
- [x] Inspect a generated sample deck, re-run the nearby API checks, and update the QA evidence and release ledger.
- [ ] Finish the full viewport and theme matrix and signed-out print recheck.
