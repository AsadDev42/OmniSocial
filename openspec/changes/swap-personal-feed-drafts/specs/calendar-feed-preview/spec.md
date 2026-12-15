## ADDED Requirements

### Requirement: A Personal planner can exchange two eligible draft times

The Calendar inspector SHALL offer a confirmed time exchange for two distinct saved, unsynced Instagram drafts under the same Personal profile. Viewing alone SHALL NOT change a post.

#### Scenario: Owner reviews and saves the exchange
- **WHEN** the operator selects two unique future draft times in one time zone and confirms the preview
- **THEN** the grid, Calendar dates and Queue dates reflect the exchanged times on reload
- **AND** both statuses remain Draft, no provider action occurs and unrelated posts retain their values

#### Scenario: Rejected exchange
- **WHEN** the operator cancels, an edit is active on either row, identity or schedule changes, either slot is ambiguous, or storage fails
- **THEN** the operation changes neither post and offers no false success state

#### Scenario: Undo is safe
- **WHEN** the operator chooses Undo
- **THEN** an unchanged pair returns to its prior times or a conflict is reported without overwriting subsequent changes
