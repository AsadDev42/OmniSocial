## ADDED Requirements

### Requirement: Account platform is picked from supported entries
The workspace SHALL expose supported account types with explicit platform selection and MUST NOT treat local account registration as a verified provider connection.

#### Scenario: Adding from Accounts with no selected platform
- **WHEN** a user opens Add account from Accounts
- **THEN** a native select lists all supported platform types and Continue is disabled until a platform is selected

#### Scenario: Adding during composition
- **WHEN** a user starts adding an account while writing a post
- **THEN** the current platform is shown and a successful local save selects the exact new handle without deleting the caption or connecting a provider

#### Scenario: User cancels before providing a handle
- **WHEN** a user dismisses the platform dialog or cancels the next step
- **THEN** no account is added and the current draft or account list is unchanged
