## ADDED Requirements

### Requirement: AI Assistant is directly discoverable
The app SHALL offer one Assistant destination in the sidebar and its mobile counterpart, independently of social-account connection.

#### Scenario: A local-mode visitor opens AI Assistant
- **WHEN** they follow the Assistant entry point without a server session
- **THEN** known shortcuts still open existing work screens with their usual access checks
- **AND** the app explains the server and local model requirement for conversation without fabricating a reply

### Requirement: Private persistent conversations
The backend SHALL authorize conversations for their owner and exact workspace and SHALL use only local inference for the chat action.

#### Scenario: An editor asks a follow-up
- **WHEN** a local model is available and the user sends a message in their thread
- **THEN** the reply uses bounded chat history and persists with the thread
- **AND** no post, message to a social account, permission or publishing state is changed

### Requirement: User-owned draft handoff
Model output SHALL remain text unless a user explicitly transfers it into a permitted Compose draft.

#### Scenario: Compose already has a caption
- **WHEN** the user chooses to use reply text
- **THEN** the app offers a safe caption decision and leaves account, media, date and first comment unchanged
- **AND** does not schedule or publish anything
