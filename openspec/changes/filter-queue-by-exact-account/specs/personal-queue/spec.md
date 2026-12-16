## ADDED Requirements

### Requirement: The Queue filters by an exact account
The Queue SHALL offer an account filter keyed by platform, normalized handle, and workspace. The result and status counts SHALL include only rows matching that account and the other active filters.

#### Scenario: Similar handles and mentions appear in search
- **WHEN** the Queue contains rows for the chosen handle, a longer handle, a caption that mentions it, and the same handle on another platform
- **THEN** the account filter shows only rows for the chosen platform, workspace, and exact normalized handle

#### Scenario: The account changes or falls outside the active workspace
- **WHEN** the operator chooses a different account, or changes workspace or platform so the selected account is unavailable
- **THEN** previous bulk selections are cleared and the selector reflects the available scope

#### Scenario: A selected post is reassigned
- **WHEN** a selected post moves to a different destination while an exact Queue account is active
- **THEN** the Queue SHALL remove that post from the selection, count, copy, status and delete actions, without discarding rows hidden only by search or status within the same destination
- **AND** a pending deletion SHALL stop if its destination scope or selection changes before confirmation
