## ADDED Requirements
### Requirement: Exact private Facebook Page selection
The product SHALL use the selected Page's credential in its original owner/admin workspace and SHALL NOT use a generic user credential as that Page.

#### Scenario: Manager reviews before selecting
- **WHEN** the manager returns from authorized Facebook OAuth
- **THEN** the browser removes the one-time handoff fragment and requests eligible Page names only with signed-in workspace access
- **AND** no Page is connected before explicit selection

#### Scenario: Permission is deliberate
- **WHEN** the manager starts ordinary Page OAuth without selecting Messenger access
- **THEN** the product does not add messaging scopes to publisher defaults

#### Scenario: Active workspace or identity changes
- **WHEN** the original manager loses access, the selected Page changes, or a stale authorization is reused
- **THEN** no different Page or workspace is updated
