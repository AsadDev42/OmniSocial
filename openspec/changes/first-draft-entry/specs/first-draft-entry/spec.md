## ADDED Requirements
### Requirement: Start a first local draft without an Overview detour
The fresh signed-out Dashboard entry SHALL offer a direct local-draft action and a separate shared-workspace sign-in action. Selecting local drafting SHALL reuse the existing browser storage consent and Compose action.
#### Scenario: Fresh user begins a draft
- **WHEN** a signed-out Dashboard visitor selects Write a draft and local setup succeeds
- **THEN** Compose opens with the caption focused and its existing local autosave, without provider setup
#### Scenario: Shared sign-in and direct destinations
- **WHEN** the visitor selects sign-in or opens a specific deep-linked destination
- **THEN** the existing sign-in or destination flow remains without being silently routed to Compose
#### Scenario: Browser blocks local storage
- **WHEN** local setup cannot be saved
- **THEN** the visitor stays at entry with the existing error and no draft is created
