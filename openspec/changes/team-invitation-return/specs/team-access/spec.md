## ADDED Requirements
### Requirement: Explicit invitation acceptance
The workspace SHALL return an invited visitor to Team after sign-in without silently accepting membership.
#### Scenario: Visitor follows a link
- **WHEN** an invited visitor signs in or registers using Settings
- **THEN** the same invitation appears with an explicit Join workspace action
#### Scenario: Permissions change
- **WHEN** a member reloads after the owner changes their role
- **THEN** the role and management actions reflect current access

### Requirement: Team review identity
Team submissions SHALL identify a destination before the owner receives a review request.
#### Scenario: Missing account
- **WHEN** an editor submits a shared post for review without a selected account
- **THEN** preserve the draft, show an account error and keep it out of the review queue
#### Scenario: Approved review
- **WHEN** an owner approves a scheduled review for the confirmed account
- **THEN** the editor sees the same record as Ready on reload
