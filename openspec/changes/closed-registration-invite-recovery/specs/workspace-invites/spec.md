## ADDED Requirements

### Requirement: Explain closed-registration invitation recovery
A workspace invitation SHALL NOT bypass closed registration.

#### Scenario: New invitee cannot create an account
- **WHEN** a new invitee attempts to register on a server where account creation is disabled
- **THEN** the server reports that registration is closed, does not create an account, and the app tells the invitee how to seek access and resume the original invitation.
