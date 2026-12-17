## ADDED Requirements

### Requirement: Select an exact Instagram professional account linked to a Facebook Page
The system SHALL require manager selection within the initiating workspace before persisting an Instagram with Facebook Login connection, with provider-confirmed Page and professional account identities. A client-link completion SHALL retain its original link scope and never enable messaging permission.

#### Scenario: Manager chooses one of several linked professional accounts
- **WHEN** the same authorized workspace manager completes Facebook Login and selects an eligible account
- **THEN** only the selected professional account and its exact Page credential are saved, never the user OAuth credential

#### Scenario: Scope was declined or Page rights do not include messaging
- **WHEN** Meta does not return requested messaging grants or the Page has no messaging task
- **THEN** the absent grants are not stored as eligible and the account is not described as Inbox ready

#### Scenario: Pair or permission changes before confirmation
- **WHEN** the linked Page or professional ID differs, the user can no longer manage that workspace, or the selection has been invalidated
- **THEN** save nothing and require a fresh authorization or correct selection
