## ADDED Requirements
### Requirement: Explicit invitation acceptance
The workspace SHALL return an invited visitor to Team after sign-in without silently accepting membership.
#### Scenario: Visitor follows a link
- **WHEN** an invited visitor signs in or registers using Settings
- **THEN** the same invitation appears with an explicit Join workspace action
#### Scenario: Permissions change
- **WHEN** a member reloads after the owner changes their role
- **THEN** the role and management actions reflect current access
