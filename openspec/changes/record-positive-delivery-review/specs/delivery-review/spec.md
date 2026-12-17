## ADDED Requirements

### Requirement: Record an independently checked publication
Queue SHALL offer a Personal owner or workspace owner/admin a positive recording action only for one exact settled hold with a private receipt matching the current Ready revision and no active submission. The server SHALL recheck the actor, exact attempt and saved revision in the existing transaction.

#### Scenario: The operator checked the original account
- **WHEN** the operator opens eligible exact delivery review and chooses to record publication
- **THEN** a cancel-first confirmation names the account and attempt and requests that the operator has checked the exact post on that account
- **AND** the result is labeled as an operator record without sending, retrying, or claiming a provider verification

#### Scenario: The existing record cannot be matched
- **WHEN** the attempt lacks a matching receipt, changes, is ambiguous or active, the role no longer permits the action, or the server does not advertise the new capability
- **THEN** the operator is not offered the positive action or their stale decision is rejected without changes

#### Scenario: The response is unknown
- **WHEN** the explicit resolution response is lost or rejected
- **THEN** the exact post status is read again without resending the write or starting a retry


### Requirement: Activity copy and edit use the exact saved Queue post
Publishing status SHALL offer Copy caption and Edit post only for a unique loaded Queue post matching the session's authorized server ID and scope. A Personal browser copy SHALL belong to the signed-in account. A browser record's local ID alone SHALL NOT match a server attempt.

#### Scenario: An unrelated Personal draft uses the same browser number
- **WHEN** a Team delivery review is opened and a local-only draft has the same numeric ID as the server post
- **THEN** the copy and edit actions SHALL use the loaded Team post, never the draft

#### Scenario: There is no current matching Queue post
- **WHEN** the current server record is not loaded or no longer matches the session or workspace
- **THEN** no copy or edit handoff SHALL target another record
- **AND** the existing authorized delivery review SHALL remain available
