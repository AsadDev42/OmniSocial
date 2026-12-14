## ADDED Requirements

### Requirement: View the workspace's WhatsApp conversations inside OmniSocial
The system SHALL show conversations and a selected thread on the existing WhatsApp screen when the active workspace is explicitly bound and the signed-in member is authorized.

#### Scenario: Open a conversation
- **WHEN** an authorized member opens the WhatsApp screen and selects a conversation
- **THEN** the selected conversation's text or media-type indicator and reported message status are shown in that screen

#### Scenario: No inbox access or missing configuration
- **WHEN** the user is signed out, unauthorized, the workspace is not bound, or the companion is unavailable
- **THEN** the screen explains the appropriate recovery without showing another workspace's data or presenting a fabricated empty or connected inbox

#### Scenario: Workspace or session changes during a request
- **WHEN** the active scope changes before a list or thread request finishes
- **THEN** the prior list and thread are removed and the late response is discarded

### Requirement: Authenticate and minimize inbox access
The system SHALL enforce active workspace membership on the server, bind the companion at deployment, and restrict the service credentials to reading the bound installation's inbox.

#### Scenario: Read-only view
- **WHEN** an authorized person views the inbox
- **THEN** the app does not send messages, mark messages read, change assignment, or alter automation
