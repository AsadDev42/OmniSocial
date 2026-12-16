## ADDED Requirements

### Requirement: Team entry prioritizes the available task
Team SHALL place the available primary action first in reading and visual order.

#### Scenario: Local planner opens Team
- **WHEN** a signed-out operator opens Team without an invitation
- **THEN** Add local assignee is the first action and reachable in the initial mobile view
- **AND** the saved assignee is available in Personal Compose without creating a server member

#### Scenario: Explicit invitation or signed-in workspace
- **WHEN** an operator follows an invitation or opens an authenticated Team workspace
- **THEN** Workspace access comes first and the existing role boundaries remain in force
