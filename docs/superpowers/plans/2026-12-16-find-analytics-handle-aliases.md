# Find Analytics records across @handle spellings

- Journey: Analytics → Last 7 days → Report for one account → Search records → read totals and chart → download the matching CSV/exact server report.
- Reproduce first: use two or more source records for that account on different days, with and without @, plus neighboring accounts and another platform.
- Add a narrow normalization rule for a meaningful @handle query, preserving current Unicode folding, general search, exact account scope, date, original data and ownership.
- Run the independent browser flow, authenticated SQLite/HTTP export regression, and neighboring existing Analytics report tests. No real provider, account connection or deployment needed for these checks.
