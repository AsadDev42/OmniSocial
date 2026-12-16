## ADDED Requirements

### Requirement: Actionable account setup without exposing cached work

Workspace entry SHALL still require an eligible current-workspace connection for data routes and SHALL offer actions that the active role can complete.

#### Scenario: A dependent teammate cannot connect

- **WHEN** a signed-in Editor or Viewer has no eligible channel
- **THEN** the work area stays locked and entry links to the existing Team directory to identify an owner or admin

#### Scenario: The browser owner needs an existing draft

- **WHEN** a signed-in browser owner cannot enter the work area yet
- **THEN** draft recovery shows only their browser-only Personal draft text, without editing, syncing or publishing
- **AND** a changed or unconfirmed session and owner cannot see draft text through recovery

#### Scenario: The only connection has expired

- **WHEN** the server returns a connected row with an expired token
- **THEN** direct navigation and Continue both keep the workspace locked until an eligible connection is present
