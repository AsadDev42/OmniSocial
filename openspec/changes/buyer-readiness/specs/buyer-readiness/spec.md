## ADDED Requirements
### Requirement: Show the complete planning journey
Visitors SHALL be able to walk through an example and calculate estimated costs without sending data.
#### Scenario: Example approval
- **WHEN** a visitor approves a sample draft
- **THEN** the example advances without creating a real approval or post

### Requirement: Optional managed setup
Hosted users SHALL be offered the same origin without overwriting existing destinations.
#### Scenario: Fresh hosted visit
- **WHEN** a new visitor opens workspace sign-in
- **THEN** the configured host is selected and the destination remains visible

### Requirement: Isolated billing rehearsal
Configured servers SHALL limit test checkout to the primary workspace owner with server-calculated prices.
#### Scenario: Returned checkout
- **WHEN** the owner checks a returned session
- **THEN** the server reads its provider status and leaves existing permissions unchanged
