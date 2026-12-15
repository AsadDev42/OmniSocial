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

### Requirement: Ready checks use the correct account
The queue SHALL check the selected handle in the active workspace before marking a provider destination Ready.
#### Scenario: Server-only account
- **WHEN** a signed-in planner promotes a draft using a confirmed server-only account
- **THEN** the queue accepts that identity without requiring a local duplicate
#### Scenario: Wrong or unavailable account
- **WHEN** the selected provider account has no matching connection or belongs to another workspace
- **THEN** individual and bulk readiness checks retain the prior status
