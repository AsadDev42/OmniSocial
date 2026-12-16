## ADDED Requirements
### Requirement: Keep manual contact input until persistence succeeds
The Contacts add form SHALL only reset and report success after the browser confirms the save.
#### Scenario: The list cannot be read, the write is denied, or the list is full
- **WHEN** adding a contact cannot be committed safely
- **THEN** every form value and existing record is retained and an actionable inline failure explains why.
#### Scenario: A retry or valid update commits
- **WHEN** the browser successfully persists the record
- **THEN** the form resets, displays success, and the contact is present after reload, including a valid merge at capacity.
