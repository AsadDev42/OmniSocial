## ADDED Requirements
### Requirement: First-run identity isolation
A new local workspace SHALL start with no saved social accounts and SHALL NOT display a starter identity in the composer when no destination is selected.

#### Scenario: New local planner adds its own account
- **WHEN** a new browser starts the local planner and saves its first account
- **THEN** only that account is available as a saved destination after reload

#### Scenario: Existing indexed data
- **WHEN** an older workspace has saved indexed account notes but no explicit account list
- **THEN** the corresponding existing account indexes are retained

### Requirement: Direct manual inbox route
The app SHALL provide a reloadable manual Inbox route, with a separate clearly identified path to the WhatsApp inbox.

#### Scenario: Return between sources
- **WHEN** a user opens the manual Inbox from WhatsApp
- **THEN** the manual records are shown and navigation can return to WhatsApp without sending a reply
