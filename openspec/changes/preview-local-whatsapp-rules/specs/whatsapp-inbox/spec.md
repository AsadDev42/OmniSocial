## ADDED Requirements

### Requirement: Preview WhatsApp rules in the local sandbox

The browser-local WhatsApp inbox SHALL allow a user to save a reply draft and pause state for each of the welcome, keyword, away, and follow-up preview rules. These controls SHALL be identified as a test and SHALL NOT start an automation, send a message, or change shared or companion settings.

#### Scenario: Review a fictional event

- **WHEN** a user previews an unpaused rule with reply text
- **THEN** the selected fictional event shows the proposed reply only
- **AND** a keyword rule previews a reply only when its test message contains the entered phrase, ignoring letter case

#### Scenario: Pause and reload

- **WHEN** a user saves a rule as paused and reloads the local inbox
- **THEN** the rule keeps its text and paused state and does not produce a reply preview
- **AND** other rules keep their own state and remain usable

#### Scenario: Storage is blocked or changed in another tab

- **WHEN** the browser cannot save a rule safely
- **THEN** the page keeps the unsaved field contents and does not claim a save
