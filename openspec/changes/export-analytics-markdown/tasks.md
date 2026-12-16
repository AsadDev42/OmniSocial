## 1. Personal analytics report

- [x] Use backend/test/analytics-markdown.test.js against a real Express and SQLite fixture for ownership, date and account boundaries, no-match, ordering, report totals, escaping, stale snapshots and CSV compatibility.
- [x] Implement the shared filter in backend/src/app.js and report renderer in backend/src/analytics-markdown.js.
- [x] Wire app.js report preview to the authenticated endpoint; exercise Settings login, server download and the report dialog in scripts/qa_analytics_authenticated_layout.py at 320, 390 and 1440px in both themes.
- [x] Recheck local CSV and print; document release boundaries.
