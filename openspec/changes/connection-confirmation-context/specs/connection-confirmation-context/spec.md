## ADDED Requirements

### Requirement: Verify the intended provider connection
The app SHALL bind provider setup to the original workspace, session, screen, platform, and account.

#### Scenario: Context changes before verification
- **WHEN** the user switches away from the setup context before confirming
- **THEN** the app does not request verification
- **AND** it asks the user to restart setup

#### Scenario: Provider result does not confirm the intended account
- **WHEN** a successful HTTP response lacks a matching connected record
- **THEN** the app does not report that the account is connected

#### Scenario: Provider result confirms the intended account
- **WHEN** the server returns the exact intended connection as connected
- **THEN** the app refreshes the list and reports the confirmation if the context remains current
