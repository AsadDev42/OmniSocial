## ADDED Requirements

### Requirement: Prioritize a Personal draft within one account
Queue SHALL provide one action to move an eligible local Personal draft ahead of other eligible drafts for the same selected platform and normalized account. Only those drafts' manual order values MAY change. No post content, timestamp, identity, status, approval, or delivery state SHALL change.

#### Scenario: Move a draft first
- **WHEN** the operator selects a specific Personal account in Queue and moves a lower eligible draft to the front
- **THEN** the Queue displays manual order with the chosen draft ahead of the account's other eligible drafts, persists the order, and keeps the affected post actions keyboard reachable

#### Scenario: Other posts and scopes remain unchanged
- **WHEN** different accounts, networks or Team posts are also present, or the chosen account has posts that are not local drafts
- **THEN** those records are excluded from the reorder and no provider or server mutation is made

### Requirement: Safe undo and failed writes
A saved reorder SHALL offer Undo that restores the affected manual order only. Both actions SHALL reject newer browser changes, mismatched ownership, or inaccessible storage rather than overwrite or claim success.

#### Scenario: Undo while order is current
- **WHEN** the user chooses Undo after a successful reorder and the affected lane and storage still match
- **THEN** the original local order returns without altering other fields

#### Scenario: Storage or queue changes
- **WHEN** another tab saved different queue data, the selected drafts are no longer the same, or local storage rejects a save
- **THEN** no priority or Undo success is shown, and no newer post data is overwritten
