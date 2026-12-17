## ADDED Requirements
### Requirement: Private Media Studio reads require a visible consumer
The app SHALL request inventory and storage capabilities when Library or the Composer Media Studio picker is opened, and not in the background while both are closed. Independent notification reads and the unread badge SHALL continue to operate.

#### Scenario: Overview or Composer reloads with the Studio closed
- **WHEN** a signed-in visitor reloads Overview or opens the Composer without opening its picker
- **THEN** neither Media Studio server endpoint is requested

#### Scenario: A visitor enters Library directly or opens the Compose picker
- **WHEN** the visitor opens Library by URL or the actual Media Studio picker in Composer
- **THEN** the storage capabilities and matching saved inventory load, and browser-only assets remain available

#### Scenario: A prior workspace response completes after a switch
- **WHEN** an authenticated reader switches workspaces while an inventory response is pending
- **THEN** the old result does not replace the selected workspace's inventory and no duplicate current-scope read is made
