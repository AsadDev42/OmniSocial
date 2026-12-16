## ADDED Requirements

### Requirement: Composer protects pending device attachments

The Composer SHALL show an accessible pending status when device files are being stored and SHALL keep the last known attachment until the new files and any required draft references are saved.

#### Scenario: Wait without losing caption work
- **WHEN** a user chooses a device file and browser storage has not finished
- **THEN** the former attachment stays visible, the caption remains editable, and neither activating Add to queue nor invoking its command saves an incomplete post
- **AND** the status durably communicates the wait until that operation ends

#### Scenario: Storage fails
- **WHEN** a new original or its draft references cannot be saved
- **THEN** show an actionable error, keep the previous media and caption, and restore access to the existing Composer actions
- **AND** a subsequent successful replacement survives reload and an explicit Queue save

#### Scenario: Scope changes
- **WHEN** the media or draft changes while the new original is prepared
- **THEN** the old upload does not replace the new context
