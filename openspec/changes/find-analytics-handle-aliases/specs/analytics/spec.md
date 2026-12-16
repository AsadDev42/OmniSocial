## ADDED Requirements

### Requirement: Analytics account-handle search

Analytics report search SHALL match an account prefix entered with @ even when stored observations for that handle omit @. It SHALL preserve the selected exact account, platform, date range, report order and saved observations across browser views and authenticated exports.

#### Scenario: Search keeps observations of an exact account
- **WHEN** the user searches for an @handle inside a selected account and period containing its decorated and undecorated spelling
- **THEN** the totals, trend and exported observations shall include both spellings within that scope without borrowing a neighboring handle, another platform or a platform total.

#### Scenario: An incomplete handle query is not a wildcard
- **WHEN** the user searches for just an @ character
- **THEN** it shall retain the existing literal search behavior, not match every account.
