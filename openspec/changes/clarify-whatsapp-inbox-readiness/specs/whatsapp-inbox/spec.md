## ADDED Requirements

### Requirement: Distinguish companion reachability from workspace inbox access

The page SHALL distinguish a reachable companion, a readable current workspace inbox, and a verified WhatsApp number. A successful public readiness check or an empty successful inbox response SHALL NOT imply a verified number or successful delivery.

#### Scenario: Companion is reachable but selected workspace is unbound

- **WHEN** the current authorized inbox request returns the existing unbound-workspace outcome
- **THEN** the inbox explains that saving a companion URL does not bind the workspace
- **AND** an owner or admin can open the existing setup guide without leaving the page
- **AND** an editor is told to ask a workspace owner

#### Scenario: Workspace inbox is empty

- **WHEN** the current authenticated workspace inbox returns an empty successful response
- **THEN** the page shows that the inbox was reached and no conversations were returned
- **AND** it does not claim that a live number or delivery has been verified

#### Scenario: Workspace request fails or becomes stale

- **WHEN** the request fails, permission is denied, or the user changes workspace or session before the response
- **THEN** failures are distinct from a readable empty inbox
- **AND** an unauthorized or stale result does not show setup details from another workspace or session
- **AND** browser-local previews remain available and do not send messages
