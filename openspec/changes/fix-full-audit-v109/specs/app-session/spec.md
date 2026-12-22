## ADDED Requirements

### Requirement: Keep server answers with the account that asked
The browser SHALL discard a server answer when the signed-in token or server address changed while it was loading, and SHALL pass the HTTP status and error code to the calling page.
#### Scenario: The account changes during a request
- **WHEN** an answer arrives after another account signed in
- **THEN** the answer is not shown and the new account stays signed in.
#### Scenario: The server rejects a request
- **WHEN** the server answers with an error in Roman Urdu
- **THEN** the page shows English text and the reason that matches the status.
### Requirement: Run one post action at a time
The browser SHALL ignore a second status change or delete for a post while the first is running.
#### Scenario: Delete is tapped twice
- **WHEN** the server is still answering the first tap
- **THEN** only one post is removed.
