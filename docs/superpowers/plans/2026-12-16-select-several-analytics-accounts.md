# Select exact Analytics accounts together

Discovery: the existing Report for control supports all rows or one exact platform/account (including a platform total). Selecting multiple named accounts is impossible, and server export accepts only one account. Daily work needs a subset without adding other brands or doubling platform totals.

1. Add a keyboard-operable chooser to Report for, using the existing tokens and modal. Choose at most ten named accounts; choosing one restores the legacy single-account path. An explicit selected set never widens automatically.
2. Match the exact canonical platform and account pair in browser results, chart/rollup, history, Top posts, CSV and Print. Keep date, platform, search and sort as intersecting filters. A missing selected account does not become all accounts.
3. Extend the authenticated export contract additively with one bounded JSON array of named pairs. Reject duplicate/mismatched input without an attachment. Reuse current SQL/digest/sort/row caps. Make one count/label for the selected scope in every rich format and retain existing account evidence. On older servers, explain that several-account export was not accepted, rather than falling back to another scope.
4. Verify the saved history, KPI/trend, actual CSV, Print preview, digested Markdown/PowerPoint/Excel on disposable SQL and browser contexts. Include same-handle different platform, an omitted account, recorded 0 / unknown blank, same-date order, missing selection and single-account fallback.
