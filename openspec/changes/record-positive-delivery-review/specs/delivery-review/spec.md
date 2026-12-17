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
