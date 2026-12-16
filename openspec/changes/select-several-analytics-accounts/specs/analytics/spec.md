## ADDED Requirements

### Requirement: Exact multi-account Analytics report

Analytics SHALL accept an explicit subset of two to ten named platform/account pairs and shall leave all current single-account and platform-total controls usable. It SHALL apply the same exact subset to the report, history and exports without borrowing data.

#### Scenario: Same spelling on different networks
- **WHEN** a user selects two accounts with the same handle on different platforms
- **THEN** each selected pair contributes only its own dated records; a similar handle, unselected platform, or platform aggregate is not included.

#### Scenario: Subset narrows by date or search
- **WHEN** a selected account has no matching records within the active filters
- **THEN** the subset remains selected without substituting other accounts or recording absent numbers as zero.

#### Scenario: Authenticated report matches the preview
- **WHEN** a server export accepts a valid subset and digest
- **THEN** it shall return only matching Personal observations in their reviewed order and on older servers shall not retry with a wider scope.
