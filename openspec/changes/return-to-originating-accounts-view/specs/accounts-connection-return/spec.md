## ADDED Requirements

### Requirement: The explicit Accounts return preserves only the originating eligible view
The Connections Back to accounts control SHALL return to the exact Accounts entry only when the detail was opened from a provable path in the same scope. With no matching Accounts origin, it SHALL open the current Accounts directory rather than move browser history outside the app or show data from a different scope.

#### Scenario: User opens and returns from a filtered Accounts screen
- **WHEN** the user searches the directory, opens a specific connection, and uses Back to accounts
- **THEN** it restores the same search, filters and appropriate keyboard focus
- **AND** browser Back does not bounce back into the abandoned detail

#### Scenario: User opens a direct detail or switches workspace
- **WHEN** there is no matching Accounts predecessor in the current scope
- **THEN** Back to accounts leads to the current safe directory
- **AND** neither an old scope nor the prior website is opened
