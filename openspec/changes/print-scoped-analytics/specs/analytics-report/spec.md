## ADDED Requirements

### Requirement: A client-readable Analytics snapshot
Analytics SHALL allow the operator to preview and print the exact observations in the current CSV scope. The snapshot SHALL disclose platform, subject, date range, search, source and metric coverage without fetching new data or sending the document.

#### Scenario: Export a focused filtered scope
- **WHEN** an operator selects a platform, exact account and period with matching observations, then opens the report preview
- **THEN** preview and print include that scope and only its matching observations in current sort order

#### Scenario: Distinguish missing data and overlapping totals
- **WHEN** a saved metric is zero, missing, or supplied by a platform aggregate
- **THEN** zero stays zero, missing stays missing, and an aggregate overlapping named accounts is excluded from the rollup but retained in the raw observations

#### Scenario: No matching data
- **WHEN** no record matches the current filters
- **THEN** Analytics cannot open a client report from another scope or invent an observation
