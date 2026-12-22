## ADDED Requirements

### Requirement: Keep navigation in view and content uncovered
The desktop sidebar SHALL stay visible while a page scrolls, and phone screens SHALL NOT leave a control behind the tab bar.
#### Scenario: A long page is scrolled on desktop
- **WHEN** the owner scrolls Settings
- **THEN** the sidebar stays in place.
#### Scenario: Messages and Comments
- **WHEN** the owner opens the sidebar or the More sheet
- **THEN** Messages and Comments are separate entries with separate counts.
### Requirement: Settings change something real
A switch or brand control SHALL change the app, or SHALL NOT be shown.
#### Scenario: A notification type is switched off
- **WHEN** the owner switches off New comments
- **THEN** the bell and its count leave comments out.
#### Scenario: A brand is used
- **WHEN** the owner uses a brand that has accounts
- **THEN** Write a post opens with that brand's account.
