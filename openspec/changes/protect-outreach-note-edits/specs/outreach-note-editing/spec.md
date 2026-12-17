## ADDED Requirements

### Requirement: Outreach notes do not overwrite newer contact decisions
A note edit SHALL commit only when the reviewed Outreach record list, stop state and browser account are still current. Its four note fields SHALL NOT rewrite status or another brand's history.

#### Scenario: Another tab records a stop while a reply note is open
- **WHEN** the old tab tries to finish its note
- **THEN** the Closed status, durable stop, and other-sender changes remain saved
- **AND** only the same browser account may copy the unsaved entry without applying it

#### Scenario: Stop state changes without a note or status write
- **WHEN** the stop is removed after an edit began on an already Closed brand
- **THEN** the note edit cannot use the old stop decision or write into the changed view

#### Scenario: Cancel
- **WHEN** an editor cancels the prompts
- **THEN** the app writes nothing

#### Scenario: Retry
- **WHEN** an editor reloads, reviews the current state, and re-enters a note
- **THEN** the app saves only the note fields for the exact brand
