## ADDED Requirements

### Requirement: Personal Queue actions do not overwrite a newer queue
Personal Queue SHALL verify the stored queue before an individual or selected status change or deletion and before undoing those actions. A changed or unreadable queue SHALL leave saved posts unchanged and explain how to retry.

#### Scenario: Status confirmation becomes stale
- **WHEN** another browser tab saves a different post while confirmation to record a publication is open
- **THEN** confirming does not change the status or create a repeat draft, and the newer draft remains saved

#### Scenario: Undo becomes stale
- **WHEN** another tab changes the saved queue before Undo is pressed
- **THEN** Undo leaves the newer saved queue unchanged and directs the operator to reload
