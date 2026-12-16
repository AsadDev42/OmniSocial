## ADDED Requirements

### Requirement: Optional invitations have an explicit, role-scoped handoff
The app SHALL guide a qualified owner or admin to Team's one invitation workflow and preserve the originating feature when explicitly entered from Connections.
#### Scenario: Invite from first-run setup
- **WHEN** a user chooses Invite teammates after workspace verification
- **THEN** present the existing invitation form scoped to the selected workspace with a return to the named feature
#### Scenario: Explicit link creation
- **WHEN** the server creates a link and the same invited member is visible
- **THEN** offer that member's existing Copy action, state that no email was sent, and never send or copy automatically
#### Scenario: Return needs setup
- **WHEN** the user has selected a workspace without a confirmed channel before pressing Continue
- **THEN** route to Connections for that workspace without silently switching or publishing
#### Scenario: Unauthorized or independent visit
- **WHEN** an incoming invitation, direct Team route, different role, or failed verification is present
- **THEN** do not offer an unauthorized form or copy action; do not inherit an unrelated prior destination
