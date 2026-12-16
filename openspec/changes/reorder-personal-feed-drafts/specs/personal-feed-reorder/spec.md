## ADDED Requirements

### Requirement: Move a saved draft across eligible Personal feed times

The Calendar inspector SHALL let a keyboard or touch user move a saved Personal Instagram draft into another future slot, shifting eligible drafts in between one slot without changing any other field except history, date and time.

#### Scenario: Move across a series
- **WHEN** the operator chooses a non-adjacent eligible draft on the same account and in the same time zone, selects shift and confirms
- **THEN** all affected times match the review after reload in the feed, Calendar and Queue
- **AND** the normal two-item swap remains available and no provider action occurs

#### Scenario: Reject stale, incomplete or cancelled moves
- **WHEN** the owner cancels, storage fails, an affected draft becomes ineligible or the schedule or account snapshot changes
- **THEN** no partial movement or false success is shown

#### Scenario: Undo the entire move
- **WHEN** Undo is requested
- **THEN** every changed draft is restored unless the saved state changed, in which case later work is retained
