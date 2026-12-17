## ADDED Requirements

### Requirement: A single Calendar List filter surface
Calendar List SHALL use the visible shared platform, workspace, status and client filters. It SHALL show one result count and hide controls specific to a date grid.

#### Scenario: Filter the list by exact destination and status
- **WHEN** the user picks a platform and status using the Calendar controls
- **THEN** the list displays only matching rows and its count agrees with the list

### Requirement: Search without losing keyboard focus
Calendar List SHALL keep the search and sort controls mounted when results change.

#### Scenario: Type several search characters on a phone
- **WHEN** each character changes the matching results
- **THEN** search keeps focus and the full query is applied

### Requirement: Keep List layout and return focus after a move
Calendar SHALL restore List after reload in the same tab without carrying forward search, account, or status scope. Selecting a different Calendar view SHALL clear the saved List preference. Rescheduling from List SHALL return focus to the same post if it is still visible, or to List search when it is no longer in the results.

#### Scenario: Reschedule and reload
- **WHEN** a user reschedules a local post in List and reloads the tab
- **THEN** the move is persisted, focus returns to the moved row before reload, and the same tab opens List without restoring old filters
