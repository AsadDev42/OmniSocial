## ADDED Requirements

### Requirement: Open saved rows
The Library SHALL offer direct access to posts only after successful import.

#### Scenario: Open a saved row
- **WHEN** a user opens a committed row
- **THEN** Composer loads that post and Back returns to the same review page

#### Scenario: No write
- **WHEN** import is cancelled or a row is excluded
- **THEN** the row has no post action

#### Scenario: Stored queue changed
- **WHEN** the saved row was removed or the queue changed in another tab
- **THEN** the open or save action stops and asks the user to reload, without recreating the row or overwriting the other tab

#### Scenario: Reload after importing
- **WHEN** a user reloads Library after saving an import
- **THEN** saved drafts remain in Queue and the previous review results are not rebuilt
