## ADDED Requirements

### Requirement: Do not list an unavailable conversation after confirmation
When an exact open conversation returns not found during the still-current workspace refresh, WhatsApp SHALL remove its actionable list row and reflect the change in its counts.

#### Scenario: Open conversation becomes unavailable
- **WHEN** the exact open conversation read returns 404 in the current workspace
- **THEN** that row and unread count are removed, other rows remain, and reply sending is disabled
- **AND** unsaved reply and note text stay on screen for copying until the user leaves the reader
