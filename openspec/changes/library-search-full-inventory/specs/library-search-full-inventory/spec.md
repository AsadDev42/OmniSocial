## ADDED Requirements

### Requirement: Whole Library search with bounded display

Library SHALL search saved item names and content before limiting rendered custom rows.

#### Scenario: Find a saved item beyond the display limit

- **WHEN** a visitor searches for the name or unique content of a saved template beyond the first 200
- **THEN** the matching template appears and actions target that exact saved item

#### Scenario: A search returns more rows than the display budget

- **WHEN** more than 200 matching saved items exist in a Library type
- **THEN** the Library renders at most 200 custom rows for that type and states that more matches exist
- **AND** an exact name match takes precedence over partial name or content matches
