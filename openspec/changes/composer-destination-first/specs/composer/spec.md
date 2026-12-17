## ADDED Requirements
### Requirement: Destination-first draft
The composer SHALL show the account before the caption and preserve identity across planning views.
#### Scenario: Edit from Calendar
- **WHEN** a user revises a dated draft reached from Calendar
- **THEN** Queue shows the updated caption once with the same identity and schedule after reload

#### Scenario: Start a caption on a small screen
- **WHEN** a user opens a new draft on a 320 CSS pixel phone
- **THEN** the native platform and account fields precede the caption and do not duplicate their destination actions
- **AND** the user can reach the caption above the bottom navigation without scrolling past optional tools
- **AND** Caption tools still opens the same optional Copilot drawer without replacing draft content
