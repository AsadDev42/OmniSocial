## ADDED Requirements
### Requirement: Analytics provider scope
The server SHALL reject a global feed unless explicitly bound to the authenticated verified owner.
#### Scenario: Global source is not bound to this verified owner
- **WHEN** a signed-in user requests refresh without an approved owner binding
- **THEN** no provider request occurs and no records are written
### Requirement: Targeted refresh and recovery
Analytics SHALL expose scoped records or an inline English recovery without replacing unrelated local content.
#### Scenario: Disconnected or older server
- **WHEN** a user starts refresh without scoped provider support
- **THEN** the interface shows recovery links without initiating an unscoped refresh
#### Scenario: Scoped provider refresh saves records
- **WHEN** the verified owner refreshes a bound feed
- **THEN** committed records update local Analytics without replacing manual or locally edited rows
