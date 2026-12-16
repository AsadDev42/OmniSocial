## ADDED Requirements

### Requirement: Add a receiving account in Manual inbox capture
OmniSocial SHALL let the operator add a browser-local receiving account on the platform currently selected for the manual message without leaving the capture screen.

#### Scenario: First receiving account is saved
- **WHEN** the operator saves a valid local account while the same inbox capture is still current
- **THEN** the account is selected for the message and every unsaved message field is preserved
- **AND** no provider connection, log entry or outbound message is created by this step

#### Scenario: Account creation cannot complete
- **WHEN** the operator cancels, the capture or workspace changes, account records change, an exact duplicate exists, or account persistence fails
- **THEN** no new account is appended and the action makes no change to the draft
- **AND** an actionable error is shown for validation or save failures
