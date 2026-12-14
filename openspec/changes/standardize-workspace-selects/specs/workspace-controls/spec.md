## ADDED Requirements

### Requirement: Consistent single-select controls
The workspace SHALL present a visually inset chevron on single-row selects without replacing native selection behavior. Long selected values SHALL NOT overlap the chevron.

#### Scenario: A user selects an option
- **WHEN** a user opens a workspace dropdown by keyboard or pointer
- **THEN** the native control changes the value and retains its accessible name and focus behavior

#### Scenario: Controls render in a workspace page
- **WHEN** a user opens a workspace page in either theme on desktop or mobile
- **THEN** visible single-row selects reserve space for their value and the inset chevron without causing horizontal page overflow

#### Scenario: High contrast mode is active
- **WHEN** the browser uses forced colors
- **THEN** the native indicator is visible instead of the workspace chevron
