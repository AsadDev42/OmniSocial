## ADDED Requirements

### Requirement: Safe website trial handoff
Compose SHALL preserve existing work until explicit confirmation of a safe replacement, even when an incoming caption matches the old one.

#### Scenario: Different platform, same caption
- **WHEN** a visitor transfers an already-used caption with a new destination
- **THEN** Cancel is focused first and keeps the old draft; explicit replacement starts a Personal draft without side recipients, schedule or prior account

#### Scenario: Storage unavailable or scope changed
- **WHEN** the saved draft changes, is in conflict, has a device file, or cannot be replaced safely
- **THEN** the old form and data remain intact and the incoming text can be copied

#### Scenario: First transfer
- **WHEN** there is no existing work
- **THEN** the editor receives the website platform, caption, first comment and media link without queueing or publishing
