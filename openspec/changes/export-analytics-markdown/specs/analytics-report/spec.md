## ADDED Requirements

### Requirement: Download an authenticated Personal Markdown report
The service SHALL return only the current user's saved observations for the selected report and SHALL reject a preview digest mismatch.

#### Scenario: Exact observations
- **WHEN** the operator reviews and downloads a matching report
- **THEN** its dates, subject, metrics, order and source match the selected rows and no provider is contacted

#### Scenario: Stale or unowned report
- **WHEN** rows differ, the selection is empty, or the session or browser owner has changed
- **THEN** no file downloads, no other scope is substituted and no data is overwritten

#### Scenario: Local operation
- **WHEN** the browser has no authenticated server or lacks secure hashing
- **THEN** CSV and native Print remain available without a broken server download control
