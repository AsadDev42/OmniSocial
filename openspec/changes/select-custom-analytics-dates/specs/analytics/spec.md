## ADDED Requirements

### Requirement: Exact Analytics report and comparison dates

Analytics SHALL accept an inclusive user-selected report date range and an optional earlier comparison range. Current and comparison periods SHALL stay separate, using saved observations only.

#### Scenario: Custom historical reporting
- **WHEN** the operator applies valid report dates
- **THEN** the chart, KPIs, history and downloads shall use matching records within those dates, not a later observation.

#### Scenario: Comparing an earlier period
- **WHEN** an exact account or platform total and an earlier comparison period have matching source observations
- **THEN** Analytics shall compare the latest matching observations, identify the actual sample dates and source, and preserve blanks and zeros distinctly. Comparison observations shall not be included in the current report download.

#### Scenario: Invalid or incomplete custom dates
- **WHEN** the dates are invalid, future, inverted, partially entered for comparison, or overlapping
- **THEN** the dialog shall explain the invalid field and leave the previously applied range unchanged.
