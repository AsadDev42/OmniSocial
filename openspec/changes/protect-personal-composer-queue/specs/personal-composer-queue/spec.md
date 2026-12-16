## ADDED Requirements

### Requirement: Refuse stale Personal Compose writes
The Personal Composer SHALL preserve the current stored queue and leave all unsaved fields available in the current tab when the queue has changed or cannot be read before a save.

#### Scenario: A sibling destination changes
- **WHEN** a newer Instagram edit has been saved in another tab and the operator saves an older LinkedIn edit
- **THEN** the Instagram edit remains saved and the second tab retains the typed LinkedIn variant with copy and reload guidance

#### Scenario: The queue changes while a confirmation is open
- **WHEN** a Personal post is confirmed after another tab changes the queue
- **THEN** no record is created or overwritten

#### Scenario: Retry after reopening
- **WHEN** the operator reopens the current Queue and reapplies their edit
- **THEN** both destination captions survive reload, Calendar, CSV and JSON
