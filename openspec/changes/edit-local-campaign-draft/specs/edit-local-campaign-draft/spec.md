## ADDED Requirements

### Requirement: Correct a saved local draft without duplicating it
Campaigns SHALL let the user reopen one saved Draft and update its planning fields in place.

#### Scenario: Save the exact draft
- **WHEN** a draft is reopened and valid changes are saved
- **THEN** the changes persist on the same draft after reload
- **AND** other records, recorded results, and the draft status are unchanged

#### Scenario: Cancel or storage refusal
- **WHEN** the user cancels or storage refuses the write
- **THEN** the previous saved draft remains intact
- **AND** failed saves retain typed changes for recovery
