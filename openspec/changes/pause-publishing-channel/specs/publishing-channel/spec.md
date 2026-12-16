## ADDED Requirements

### Requirement: Authorized connection-specific scheduling
A connected BulkPublish channel supported by the scheduler SHALL expose its scheduling policy to workspace members. Only an active owner or admin SHALL change it after presenting its current revision and workspace. Every accepted change SHALL be audited and survive restart.

#### Scenario: Pause one connection
- **WHEN** an owner pauses a channel while another account has a due post
- **THEN** the paused account retains its post without a delivery attempt and the other can proceed independently

#### Scenario: Stale, unauthorized or wrong workspace
- **WHEN** a client submits a stale decision or lacks permission
- **THEN** no policy, queue or audit state is changed

### Requirement: Resume without catch-up
The scheduler SHALL exclude paused and missed slots before taking its batch and recheck before each provider handoff. The application SHALL show the hold reason against the exact server post in Queue.

#### Scenario: Resume with missed posts
- **WHEN** an authorized operator resumes a paused connection
- **THEN** only slots later than the resume minute may be dispatched and the existing Edit flow can move a missed post into the future

#### Scenario: Late pause
- **WHEN** pausing interrupts provider preparation before the final dispatch starts
- **THEN** no publish request is made and the post stays Ready without a retry penalty
