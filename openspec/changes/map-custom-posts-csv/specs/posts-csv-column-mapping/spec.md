## ADDED Requirements

### Requirement: Posts CSV users can map custom headers without guessing a destination
The Posts CSV importer SHALL offer explicit mapping of Platform, Caption, Account, Date, Time and Time zone when a file is missing either recognized required heading. Existing recognized headers may be preselected. Platform and Caption SHALL have distinct sources, no source SHALL be used twice, and selecting a mapping SHALL NOT create any posts.

#### Scenario: A custom file has two possible caption headers
- **WHEN** neither heading is recognized
- **THEN** the user chooses the one exact indexed source before reviewing file rows
- **AND** the app does not guess or save any content until the canonical draft import is confirmed

#### Scenario: Canonical optional metadata and Team markers
- **WHEN** the mapping form receives a file with existing first-comment, status or Team headers
- **THEN** those column positions retain their original parser rules and cannot be remapped
- **AND** only explicitly approved Personal drafts may enter Queue

#### Scenario: Standard CSV
- **WHEN** the file has both recognized required headings and no duplicate headers
- **THEN** the existing row review opens without an extra mapping step

#### Scenario: Abandon mapping or draft review
- **WHEN** a user cancels either step
- **THEN** no post is added and the same file can be selected again
