## ADDED Requirements

### Requirement: Discoverable draft handoff
The public website SHALL offer a single primary editable example with real local draft handoff and readable local versus connected guidance.

#### Scenario: Phone visitor starts a real local draft
- **WHEN** a visitor edits the sample caption, selects a platform and continues to the local planner
- **THEN** Compose opens the same draft and preserves it through a reload without publishing or signing in

### Requirement: Distinct editing and delivery states
Compose SHALL keep optional controls reachable and the Queue SHALL distinguish editorial readiness from delivery.

#### Scenario: A ready post is saved without a provider
- **WHEN** someone saves a ready post in the browser planner
- **THEN** Queue indicates a manual handoff and never claims scheduling or successful delivery

### Requirement: Distinct engagement routes
Inbox and Comments SHALL remain separate destinations and say whether operations are manual or require connected sources.

#### Scenario: An account supplies no connected messages
- **WHEN** a user opens the message or comment workspace without the relevant connected capability
- **THEN** the interface identifies the dependency without implying the feed is merely empty
