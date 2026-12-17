## ADDED Requirements

### Requirement: Read only the exact Facebook-linked Instagram inbox
The system SHALL read the verified Instagram professional account's incoming and outgoing message text through its original linked Page using Facebook Graph v27, within existing workspace permissions, with no reply controls and no more than twenty message details per request.

#### Scenario: A workspace editor selects a linked Instagram account
- **WHEN** all documented grants and the Page messaging task are present and the bearer identifies the saved Page and current Instagram professional account
- **THEN** the app shows only that account's Instagram conversations and text from the selected thread under a separate read-only mode

#### Scenario: Old, disabled or mismatched setup
- **WHEN** consent is missing, the saved link changed, or a provider response does not match the exact account/thread
- **THEN** show a setup or refresh error rather than falling back to another credential, saving messages or fabricating history
