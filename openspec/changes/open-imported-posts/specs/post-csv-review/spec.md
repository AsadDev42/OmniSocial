## ADDED Requirements

### Requirement: Open saved rows
The Library SHALL offer direct access to posts only after successful import.

#### Scenario: Open a saved row
- **WHEN** a user opens a committed row
- **THEN** Composer loads that post and Back returns to the same review page

#### Scenario: No write
- **WHEN** import is cancelled or a row is excluded
- **THEN** the row has no post action
