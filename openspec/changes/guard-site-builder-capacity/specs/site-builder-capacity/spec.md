## ADDED Requirements

### Requirement: Preserve work at local editor capacity
Sites and Funnels SHALL prevent creating an item past its reload limit without changing the saved projects or selected item.

#### Scenario: At the project, page or visual block limit
- **WHEN** the user tries to add another project, page or block at its limit
- **THEN** there is no storage write or selection change
- **AND** the editor explains the limit and how to make space

#### Scenario: Update an existing Link in Bio
- **WHEN** the project list is full and an existing Link in Bio is refreshed
- **THEN** it retains its identity without needing another project slot
