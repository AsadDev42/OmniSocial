## ADDED Requirements

### Requirement: Find test conversations
The inbox SHALL match formatted phone labels by digits and reveal a successfully saved test conversation.

#### Scenario: Filtered creation
- **WHEN** a user creates a numbered lead during a search
- **THEN** the new thread opens in All with search cleared and remains searchable by compact digits after reload

#### Scenario: Storage unavailable
- **WHEN** the browser rejects a new lead
- **THEN** the list and filters stay unchanged and a save error appears
