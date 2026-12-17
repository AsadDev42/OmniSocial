## ADDED Requirements

### Requirement: Verify native Instagram credential extension
The system SHALL request a longer-lived native Instagram Login credential only in the signed-in manager flow, and SHALL preserve the verified exact account, actual original grants, and server-only secret handling.

#### Scenario: Exact long-lived credential
- **WHEN** native Instagram returns a bounded longer expiry and both provider subjects match the originally verified account
- **THEN** the system saves the encrypted extended credential and its actual expiration without claiming scheduled renewal

#### Scenario: Provider extension is unavailable
- **WHEN** the optional extension endpoint fails before returning a valid extended credential
- **THEN** the system retains the verified short token with its actual short expiry

#### Scenario: Identity or authority has changed
- **WHEN** the extended credential identifies a different subject, the manager loses permission, or the connection changes before commit
- **THEN** the system refuses to replace the existing connection

### Requirement: Return the signed-in manager to Connections
The system SHALL validate the manager's return URL against the exact app origin and Connections entry, return no credential in the URL, and show the actual saved account rather than trusting a browser success marker.

#### Scenario: First login or exact reconnect completes
- **WHEN** the signed-in manager starts native Instagram Login from Connections and the provider callback verifies the requested account
- **THEN** the browser returns to Connections, and a reconnect preserves the exact prior connection identifier and does not silently broaden permissions
