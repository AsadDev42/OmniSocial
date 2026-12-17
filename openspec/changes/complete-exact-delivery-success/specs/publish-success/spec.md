## ADDED Requirements

### Requirement: Acknowledged publication attaches only to the submitted revision
The scheduler SHALL mark a current post Posted after an accepted publishing outcome only when the privately saved handoff receipt matches the exact submitted snapshot, the current post is Ready, and its delivery-relevant fields still match that snapshot. The comparison SHALL ignore only scheduling-independent bookkeeping: record timestamps, order, assignee, approval actor and manually recorded results.

#### Scenario: An edited post receives an older provider success
- **WHEN** the provider confirms an attempt but any delivery-relevant field changed after its handoff
- **THEN** the queue records the historical successful attempt with a note that the current revision was not marked Posted
- **AND** the worker creates no repeat drafts or follow-up jobs for that stale revision

#### Scenario: The submitted revision remains current
- **WHEN** the provider confirms an attempt and the receipt matches the submitted snapshot and the current Ready post has the same delivery-relevant fields
- **THEN** the worker marks that revision Posted and leaves ordinary repeat and follow-up logic unchanged

#### Scenario: The submitted content stays the same when bookkeeping changes
- **WHEN** a provider response succeeds after a sort, assignment, approval or reporting-only update
- **THEN** the sent post is marked Posted and that bookkeeping edit is preserved
- **AND** the unchanged publication does not become eligible for another automatic send
