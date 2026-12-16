## ADDED Requirements

### Requirement: New post does not silently resume editing a queued record
When a user selects New post from Overview, Queue or Calendar, the Composer SHALL open a fresh form or the independent unqueued draft. It SHALL prompt before closing an active edit and SHALL not write either record on navigation alone.

#### Scenario: Keep the existing edit
- **WHEN** New post is selected with an active edit and the user cancels the handoff
- **THEN** navigation stays on the current screen and the edit remains resumable from Compose with the unsaved text intact

#### Scenario: Leave the existing edit
- **WHEN** New post is selected with an active edit and the user confirms the handoff
- **THEN** the existing queued record remains unchanged and Composer enters creation mode with the independent, unqueued draft or an empty caption
