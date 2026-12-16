## ADDED Requirements

### Requirement: Show only saved accounts and reveal the requested list
The browser SHALL distinguish saving a local draft identity from authorizing a provider and SHALL show all accessible connections after View all.

#### Scenario: Save blocked by storage
- **WHEN** local storage refuses a quick add
- **THEN** the typed identity remains editable and no new account appears in lists

#### Scenario: Retry and view all
- **WHEN** the operator retries successfully then opens an exact account and chooses View all connections
- **THEN** the account survives reload and previous Connections search and status filters do not hide any rows
- **AND** navigation does not authorize a provider or alter unrelated Accounts filters
