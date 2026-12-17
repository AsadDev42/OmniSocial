## ADDED Requirements

### Requirement: The public directory shall lead directly to applicable setup
The server routes group SHALL link to the existing app Direct Connect workflow through a native Publishing guide link that is available in a filtered result and without JavaScript. Help SHALL distinguish the signed-in server and appropriate role prerequisites from a locally saved account label without implying live verification.

#### Scenario: A signed-out visitor finds a server route
- **WHEN** the visitor finds Slack under additional server routes and follows its setup
- **THEN** the guide explains Direct Connect and opens Connections without connecting or collecting credentials and the app shows that a server is needed

#### Scenario: A visitor chooses not to set up optional delivery
- **WHEN** the visitor follows the handoff with no server
- **THEN** the guide still offers a manual route and the separate messaging and account-label paths remain available
