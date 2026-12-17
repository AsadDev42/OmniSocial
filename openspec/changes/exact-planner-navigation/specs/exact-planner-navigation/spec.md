## ADDED Requirements

### Requirement: Keep the Calendar filter scope in Queue
Opening a Calendar day in Queue SHALL carry the date, workspace, platform and status currently selected. Reload and Back/Forward SHALL restore the scoped Queue history entry. A new post from that Queue SHALL take the date and workspace but stay a Draft.

#### Scenario: Open filtered day
- **WHEN** a user opens a day visible under Instagram and Draft filters
- **THEN** Queue shows only matching posts for that day and those filters survive reload

### Requirement: Reopen the exact Personal draft after saving
Successful persistence of a Personal draft in Compose SHALL offer an Open in Queue action for its exact record without publishing or opening unrelated posts.

#### Scenario: Open a saved draft
- **WHEN** a user follows the save confirmation to Queue
- **THEN** Queue shows the saved post, and Edit returns the same caption and first comment

### Requirement: Connection history follows its original workspace
A connection detail history entry SHALL render the exact account only in its original browser mode and signed-in workspace context. In a different context it SHALL show the current connection directory and shall not replay the previous workspace's filters.

#### Scenario: Back after switching workspaces
- **WHEN** history returns to a connection detail that was opened in a different workspace
- **THEN** the current workspace stays selected and its normal Connections list appears
