## ADDED Requirements

### Requirement: Requests to user-supplied addresses stay on the public internet
The server SHALL check the network address it connects to, at the moment it connects, for webhooks, feeds, sign-in providers and link shorteners.

#### Scenario: The name changes its address after the check
- **WHEN** a host name passes the first check and then resolves to a private address
- **THEN** the request fails and nothing is sent to the private address

### Requirement: Sign-in grants are spent once
An authorization code and a refresh token MUST each be exchanged at most once, also when two server processes share one database.

#### Scenario: Two exchanges at the same time
- **WHEN** the same code is exchanged twice
- **THEN** one exchange succeeds and the other answers `invalid_grant`

### Requirement: The app never claims a save that failed
The app SHALL tell the user when a change could not be saved and SHALL put back what was shown before.

#### Scenario: Browser storage is full
- **WHEN** a post is moved from the assistant and the browser cannot save it
- **THEN** the post keeps its old time and the message says that it was not saved

### Requirement: The sign-in stays with its own server
The API tester SHALL send the signed-in token only to the server the user signed in to.

#### Scenario: Another address is typed
- **WHEN** the tester is pointed at a different server
- **THEN** the request goes out without the sign-in token
