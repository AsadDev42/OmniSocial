## ADDED Requirements

### Requirement: Selected brand handoff
The client SHALL navigate from a selected result to that specific saved outreach record, not to a fuzzy group of matches.

#### Scenario: Previous filter or similar name
- **WHEN** a planner opens a brand excluded by the current status filter that shares its name prefix with another record
- **THEN** the current status filter clears, only the exact record appears, and the visible title receives focus without mutating saved data

#### Scenario: Broaden the result
- **WHEN** the planner edits or clears the brand search
- **THEN** ordinary text matching resumes

#### Scenario: Stale selection
- **WHEN** saved outreach data changed since the result was collected
- **THEN** the client asks for a reload without changing records or opening the wrong brand

### Requirement: Palette section names
The client SHALL recognize the existing Competitors and Connections labels in global search.

#### Scenario: Use the names shown in the product
- **WHEN** the user searches for either label and chooses the section
- **THEN** the appropriate existing screen opens without adding another navigation item
