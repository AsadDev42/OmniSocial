## ADDED Requirements

### Requirement: Show exact channel access before optional controls
Connections SHALL display the current access status before workspace preferences while keeping exact account search and platform restrictions.

#### Scenario: Planning-only account
- **WHEN** a local planner opens Connections and chooses a manual-only platform
- **THEN** the platform remains visibly manual, with no provider request made by the layout

### Requirement: Prioritize the relevant Team roster
Team SHALL preserve local-first ordering when signed out and workspace-first ordering when signed in or following an invitation. Workspace maintenance actions SHALL remain role-gated after the online roster.

#### Scenario: Reach online access from a narrow local view
- **WHEN** a signed-out user chooses Workspace access from Local assignees
- **THEN** focus moves to the existing Workspace access heading without leaving Team or signing in

#### Scenario: Inspect the workspace as a viewer
- **WHEN** a viewer opens Team
- **THEN** the roster remains readable without exposing owner deletion or invitation actions
