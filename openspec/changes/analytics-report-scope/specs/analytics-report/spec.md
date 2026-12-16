## ADDED Requirements

### Requirement: A single account report
Analytics SHALL distinguish individual accounts, per-platform totals and all accounts. The active selection SHALL constrain summary, detail, records and CSV, without changing stored values or authorizations.

#### Scenario: Choose a named account
- **WHEN** the operator selects a comparison card on a platform containing several accounts
- **THEN** the report identifies that account, the record count and export include only its matching dated observations, and the user can switch back to all matching accounts

#### Scenario: Search or date filter has no results
- **WHEN** the selected account has no observations matching the current report filters
- **THEN** CSV is disabled, a reason is visible, and another account's data is never substituted

### Requirement: Explain report evidence
The report SHALL identify observation sources, dates and excluded records while distinguishing a snapshot from the raw records in the download.

#### Scenario: Report contains aggregate and named observations
- **WHEN** both types match
- **THEN** summary totals avoid double counting, the exclusion is disclosed, and choosing the platform aggregate explicitly returns its own dated observations

#### Scenario: Operator records a new observation
- **WHEN** the operator uses the report's manual entry link with an exact account selected
- **THEN** an empty editor opens for that account, but an in-progress edit is not replaced
