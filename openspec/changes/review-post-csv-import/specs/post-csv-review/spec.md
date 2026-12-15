## ADDED Requirements

### Requirement: The operator can review a posts CSV before import

The Personal posts CSV workflow SHALL expose the original line and the previewed destination and time for each accepted draft, or an actionable reason why the row is excluded.

#### Scenario: Mixed data with blank and quoted multiline rows
- **WHEN** a CSV contains valid drafts, duplicates, Team rows and invalid dates
- **THEN** each diagnostic uses its actual starting file line
- **AND** confirmation does not change status to Ready or send anything

#### Scenario: No valid row or changed queue
- **WHEN** all rows are excluded, or another tab changes the queue during preview
- **THEN** the queue remains unchanged and the diagnostic results remain available
