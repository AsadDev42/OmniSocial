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

### Requirement: Count only matching client-group posts
The current client group SHALL constrain all four Calendar views and the Queue before counting, pagination or selection. An explicit post assignment SHALL win over channel inference. Inference SHALL require an unambiguous matching account in the same workspace. An exact saved-post receipt SHALL stay independent of the active list filter.

#### Scenario: Open a populated day under a client filter
- **WHEN** other groups fill the day or the first page of Queue
- **THEN** the selected group's posts are visible and the counts match the eligible rows

#### Scenario: Switch groups with a Queue selection
- **WHEN** a user changes or clears the active client group
- **THEN** stale bulk selections do not carry over to the new group

### Requirement: Reload client groups for the active workspace
Client-group lists and selected filters SHALL clear on session or workspace switches. Hosted reads SHALL only populate the requested workspace and SHALL ignore stale responses. A hosted error SHALL offer Retry, not reveal browser-only groups. Hosted mutations SHALL not populate browser-only storage.

#### Scenario: Switch workspaces before an old group list arrives
- **WHEN** the first workspace request is delayed and the user switches to a second workspace
- **THEN** the old response cannot replace the second workspace's list or reinstate its previous filter

#### Scenario: Sign out after listing hosted groups
- **WHEN** the user signs out
- **THEN** only browser-local groups are presented

### Requirement: Do not apply an unrelated client filter to an explicit planner workspace
Calendar and Queue SHALL show the selected workspace's posts when the remembered client group is from another scope. The views SHALL make the inactive filter clear without changing the Team workspace. Returning to the compatible scope during the same visit SHALL restore the group filter. Changing Queue workspace SHALL clear bulk selections.

#### Scenario: Drill into another team's date without switching Team workspaces
- **WHEN** a planner has a group from workspace A selected, opens workspace B in Calendar, then opens a date in Queue
- **THEN** both views show workspace B only and retain unrelated date, status and platform selections

### Requirement: Restore the client filter on the dated Queue entry
A Calendar-to-Queue entry SHALL restore the exact client filter on reload and history navigation only under the same authorized client context. Pending or unavailable groups SHALL not broaden the results. Clearing the dated entry's client filter SHALL leave the date and its other filters intact.

#### Scenario: Reload a Queue date opened from a filtered Calendar
- **WHEN** a date has posts from multiple groups and the user opens it with one group active
- **THEN** reloading the dated Queue preserves that group and never displays unrelated posts during verification
