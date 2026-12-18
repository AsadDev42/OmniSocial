## ADDED Requirements

### Requirement: Full Media links search

Library SHALL search all its media links by name or URL before limiting the visible results.

#### Scenario: Look up a saved link past the visible limit

- **WHEN** a visitor searches for a saved media link beyond the first 200
- **THEN** the exact matching link is available for its existing actions
- **AND** the existing search count discloses additional matches when the display is capped
