## ADDED Requirements

### Requirement: Library inventory precedence
The main Library SHALL put upload and inventory search ahead of optional storage details and preserve separate saved item search.

#### Scenario: Browse and upload media
- **WHEN** a user opens Library
- **THEN** media upload and search are visible without opening a specialist tool
- **AND** optional file limits, alt text and storage details remain available

#### Scenario: Use a specialist tool
- **WHEN** a user selects a specialist tool or returns to media inventory
- **THEN** the selected view opens in the same route
- **AND** focus stays on the tool control without initiating any provider request solely from opening the list
