## ADDED Requirements

### Requirement: Inclusive repeat end date
A post with a repeat interval SHALL accept an optional last date for generating later drafts, interpreted as a calendar date in that post's time zone. The limit SHALL persist on generated repeat drafts, survive reload, backup and capable sync, and SHALL NOT alter any existing schedule, content or publication status.

#### Scenario: Create only allowable repeat drafts
- **WHEN** recording publication, explicitly creating a repeat draft, or confirming delivery would create a new draft on or before the end date
- **THEN** the repeat workflow can create one draft with the same end date, subject to existing permissions and duplicate checks

#### Scenario: Stop at the end
- **WHEN** the next draft's date is after the last date
- **THEN** no repeat draft is created and the existing source and other drafts are preserved

### Requirement: Protect recurrence metadata
The API and browser SHALL reject invalid limits and SHALL NOT silently convert a limited series into an unlimited series using an older sync contract.

#### Scenario: Omitted field or incompatible schema
- **WHEN** an older client attempts to replace personal records with saved repeat limits
- **THEN** the server rejects the write; an unsupported server cannot erase an existing browser limit

#### Scenario: No active recurrence
- **WHEN** an operator stops future repeats or explicitly chooses No repeat
- **THEN** the original rule's end date is cleared and already-created drafts are kept
