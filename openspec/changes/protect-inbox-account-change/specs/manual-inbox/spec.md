## ADDED Requirements

### Requirement: Changing a Manual Inbox receiving account uses current records
The browser SHALL only save an account correction for the reviewed message and session, against the account list that was shown.

#### Scenario: Another tab removes a receiving account
- **WHEN** a user confirms a receiving account removed by another tab while the prompt was open
- **THEN** no Inbox record is changed, and feedback directs the user to reload and choose again.

#### Scenario: The user chooses a saved account after reloading
- **WHEN** the user reopens the same manual message and chooses a valid receiving account
- **THEN** the account change survives reload and the original message, reply draft and status remain unchanged.
