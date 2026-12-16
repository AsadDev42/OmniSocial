## ADDED Requirements

### Requirement: Edit a saved browser-local idea without recreating it

The Library Ideas Board SHALL let the user edit an existing idea's title, channel tag and notes without changing the idea's ID, stage, creation date, order, other ideas, or posts.

#### Scenario: Open, update, reload and restore
- **WHEN** the user finds an idea, saves a valid title, channel tag and notes, and reloads
- **THEN** that card shows the edits in its original stage
- **AND** Personal JSON backup and restore and any later explicit Composer handoff use the updated idea

#### Scenario: Cancel or reject an unsafe edit
- **WHEN** the edit is cancelled, fields are invalid, a duplicate or stale record is detected, or storage cannot save safely
- **THEN** the action does not replace saved work
- **AND** validation, conflict and save errors preserve the entered text and identify the next step

#### Scenario: Keep other cards current
- **WHEN** another tab changes a different record while the editor is open
- **THEN** saving a still-current idea preserves the other tab's changes
