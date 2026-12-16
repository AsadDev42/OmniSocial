## ADDED Requirements

### Requirement: Local assignments and workspace permissions are distinct
Team SHALL edit local roles only through the local assignee dialog and distinguish them from actual workspace membership.

#### Scenario: Operator changes a local role
- **WHEN** the operator changes a role to Admin, saves and reloads
- **THEN** the roster shows a local Admin label without claiming a workspace permission change
- **AND** no workspace request is required and the signed-out count refers only to local assignees

#### Scenario: Operator has shared workspace access
- **WHEN** the operator adds a local assignee with the same email as a new invitation
- **THEN** local editing does not create membership and only the existing invite control creates a pending invitation
- **AND** the signed-in count includes only active workspace members
