## ADDED Requirements

### Requirement: Export the saved Personal workspace
Personal backup SHALL contain the current saved records in browser storage, not older values retained in the initiating tab.

#### Scenario: A second tab saves a newer record
- **WHEN** the operator starts a backup in an older tab after a second tab saves a Personal record and draft
- **THEN** the downloaded file contains the newer saved record and draft

#### Scenario: Storage is interrupted
- **WHEN** a multi-category write is incomplete or saved data cannot be read safely
- **THEN** export does not create a partial download or modify the workspace

#### Scenario: Personal and device boundaries
- **WHEN** a Personal backup is exported and restored
- **THEN** Team data, sign-in settings and device-only original files stay excluded
