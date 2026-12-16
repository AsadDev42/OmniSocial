## ADDED Requirements

### Requirement: Prior-period Analytics comparison

The selected Analytics scope SHALL compare the latest matching current observation with the latest observation of the same source and scope from the immediately preceding equal-length 7- or 30-day window.

#### Scenario: Scope and source match
- **WHEN** a selected scope has a matching current observation and same-source preceding-window observation
- **THEN** the detail shall show the dates and source and compare reported values, with explicit missing values and numeric zero changes.

#### Scenario: Prior data is not comparable
- **WHEN** only a different scope, source or time window has an older observation
- **THEN** the detail shall state that no matching prior observation exists instead of borrowing a baseline or showing a zero.

#### Scenario: All time has no prior window
- **WHEN** an unlimited range or no exact scope is selected
- **THEN** the detail shall not present a fixed prior-period comparison.
