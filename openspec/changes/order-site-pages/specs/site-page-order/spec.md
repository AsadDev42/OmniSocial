## ADDED Requirements

### Requirement: Preserve identity and entry-page intent when moving a page
The editor SHALL move only the selected page one position, preserving all page identities, content, slugs and saved versions.

#### Scenario: The move changes the first page
- **WHEN** the selected page moves across first position
- **THEN** confirmation identifies the new index.html entry before writing
- **AND** a canceled, stale or failed write never changes the draft

#### Scenario: The new order is exported
- **WHEN** the project is reloaded or exported after the move
- **THEN** selection and order survive reload, the generated navigation follows that order, and custom HTML is not edited
