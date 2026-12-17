## ADDED Requirements

### Requirement: A single Calendar List filter surface
Calendar List SHALL use the visible shared platform, workspace, status and client filters. It SHALL show one result count and hide controls specific to a date grid.

#### Scenario: Filter the list by exact destination and status
- **WHEN** the user picks a platform and status using the Calendar controls
- **THEN** the list displays only matching rows and its count agrees with the list

### Requirement: Search without losing keyboard focus
Calendar List SHALL keep the search and sort controls mounted when results change.

#### Scenario: Type several search characters on a phone
- **WHEN** each character changes the matching results
- **THEN** search keeps focus and the full query is applied
