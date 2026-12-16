## ADDED Requirements

### Requirement: Separate Team and Personal storage
A Team-only Compose save or refresh SHALL NOT replace browser-persisted Personal posts, assignments or drafts.

#### Scenario: A second tab saves a Team edit
- **WHEN** the Personal queue has been changed in another tab and a stale tab saves a Team edit
- **THEN** the verified Team edit succeeds on the server and the new Personal queue remains unchanged
- **AND** in-progress Personal Composer values and saved assignments are not rewritten

#### Scenario: A server Team update arrives
- **WHEN** a Team refresh adds, removes or updates a Team post without changing a post's scope
- **THEN** render the latest Team state without persisting the unrelated Personal queue
