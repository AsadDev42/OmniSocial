## ADDED Requirements

### Requirement: Installation-scoped Support operators
The system SHALL expose a private Support operator inbox only to an authenticated account explicitly identified by an existing account ID in the installation operator allowlist when the server starts. A workspace or client role alone SHALL NOT grant access.

#### Scenario: Operator intake is opt-in
- **WHEN** a requester visits an installation without an active configured operator
- **THEN** the report remains available to the requester and staff workflow is reported unavailable

#### Scenario: A real installation operator opens a report
- **WHEN** the listed existing operator opens the staff inbox
- **THEN** they may read eligible reports, without leaking addresses or other product data

### Requirement: Revision-checked private Support events
The system SHALL record messages, staff close, and requester reopen as ordered private events on an exact report, with no outbound communication.

#### Scenario: The ticket changes before a user submits
- **WHEN** a manually submitted update refers to a stale revision
- **THEN** no new event is recorded and the current report must be refreshed before another attempt

#### Scenario: The UI retries after losing the response
- **WHEN** the same actor repeats the same action with an identical key, revision and message
- **THEN** the original event is returned without another write
