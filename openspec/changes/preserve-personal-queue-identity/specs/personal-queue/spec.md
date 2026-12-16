## ADDED Requirements

### Requirement: Local post identity stays distinct
The browser MUST avoid assigning a new ID already occupied by any loaded local row. Reload and restore MUST preserve valid IDs rather than renumbering existing rows.

#### Scenario: Same clock tick after a reload
- **WHEN** the user saves a draft and another tab loads the queue and saves its own draft at the same clock tick
- **THEN** both drafts have different IDs and editing, deletion, and undo target the exact selected row

#### Scenario: Import repairs a missing identity
- **WHEN** an import has a row without an ID before a row with a valid ID
- **THEN** the repair preserves the valid ID and assigns the missing identity a distinct number
