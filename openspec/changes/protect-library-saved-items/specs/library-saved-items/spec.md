## ADDED Requirements

### Requirement: Library Saved Items actions respect the reviewed list
Local Library mutations SHALL reject detected stale or unavailable personal storage rather than overwriting it with a previous view. Rejection of Add SHALL leave the typed name and text intact.

#### Scenario: A second tab saves into a stale list
- **WHEN** a first tab saves a caption and a stale second tab attempts to save another caption
- **THEN** the first caption survives and the second tab refreshes its list
- **AND** the user can retry with the same unsaved text

#### Scenario: The reviewed list changes during Edit or after Delete
- **WHEN** another tab changes the list before the current Edit is accepted or Delete is undone
- **THEN** the outdated mutation is stopped and does not overwrite the newer list
