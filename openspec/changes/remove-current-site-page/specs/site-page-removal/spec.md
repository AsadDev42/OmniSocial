## ADDED Requirements

### Requirement: Remove exactly the confirmed page
The browser editor SHALL allow the exact selected page or funnel step to be removed when another page remains, without changing saved versions or any other project.

#### Scenario: The user confirms a middle page
- **WHEN** the user confirms its title and slug without the project changing
- **THEN** only that page is removed, the next surviving page is selected, and preview and ZIP use the remaining pages after reload

#### Scenario: Last page, canceled confirmation, stale data, or failed write
- **WHEN** the editor has no replacement page or the confirmed state is no longer current or cannot be saved
- **THEN** the project remains unchanged and the editor does not report a successful removal

#### Scenario: A new page after removal
- **WHEN** the editor adds a new page after deleting a middle page
- **THEN** the generated default slug does not duplicate any remaining page
