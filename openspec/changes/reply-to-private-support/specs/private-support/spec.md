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

### Requirement: Deliberate exit from unsaved Support text
The Help and support dialog SHALL confirm discarding unsaved request or reply text before a user-triggered Close or Escape. Cancel SHALL keep the exact text without writing it to browser storage or the server. A clean dialog SHALL close immediately. An explicit exit SHALL NOT hide an in-flight write. A changed authentication session SHALL still clear the dialog immediately.

#### Scenario: Accidental exit while writing
- **WHEN** the requester or operator has typed an unsaved request or reply and chooses Close or presses Escape
- **THEN** the discard confirmation defaults to Cancel, and Cancel preserves the exact unsaved text

#### Scenario: Clean exit or end of session
- **WHEN** the dialog is clean, the user explicitly discards, or the authentication session changes
- **THEN** it closes without submitting the draft

### Requirement: Match Support follow-ups to server availability
The owner SHALL be able to create and read a private report without a configured operator. A record SHALL not offer reply or reopen unless the exact detail response confirms staff availability. Loss of staff while a reply is being edited SHALL preserve its unsent text without claiming a revision conflict or successful reply.

#### Scenario: No configured staff or last operator removed
- **WHEN** the exact record is read without a configured operator, or the server rejects a follow-up because no operator remains
- **THEN** the record is read-only, any entered reply remains copyable, and private record intake remains available
