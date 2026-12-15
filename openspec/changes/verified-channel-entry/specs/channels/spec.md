## ADDED Requirements
### Requirement: Workspace entry follows confirmed connections
The app SHALL keep browser-only records distinct from a verified provider row.
#### Scenario: New server workspace
- **WHEN** there is no confirmed connection
- **THEN** display a platform picker without default owner accounts
#### Scenario: First connection
- **WHEN** a connection is confirmed
- **THEN** allow daily work and offer optional Team setup
#### Scenario: Last channel removed
- **WHEN** no confirmed connections remain in server mode
- **THEN** restore the setup prompt on data routes
