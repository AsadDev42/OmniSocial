## ADDED Requirements

### Requirement: Personal private support record
With a configured server session, the app SHALL only return a support reference after a manually entered category, subject and text have been persisted to the authenticated owner's account. Creation with the same account, same idempotency key and same normalized text SHALL return the same reference without another record.

#### Scenario: Operator-free server
- **WHEN** the user saves a support record
- **THEN** the status is Recorded, and the server states that no staff delivery or notifications are available

#### Scenario: Other account looks for a private record
- **WHEN** a different account queries support history or a record
- **THEN** only the different account's own history is shown and an inaccessible reference behaves exactly like a nonexistent one

#### Scenario: Return after server restart or retry
- **WHEN** the requester opens the same private history or retries the same saved payload
- **THEN** the reference and the content remain identical, with one stored record
