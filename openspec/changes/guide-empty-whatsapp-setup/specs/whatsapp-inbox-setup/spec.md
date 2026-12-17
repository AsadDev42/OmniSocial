## ADDED Requirements
### Requirement: An empty WhatsApp workspace inbox has an accurate next step
An empty response SHALL NOT imply a verified WhatsApp number. The owner or admin SHALL be able to open the existing same-page setup guide from the empty Inbox without running a readiness check, and an editor SHALL see an owner handoff. The first incoming conversation SHALL replace the empty state. Local practice and unauthorized viewers retain their existing boundaries.

#### Scenario: A manager opens a bound, empty workspace inbox from an exact account
- **WHEN** the manager chooses Review workspace setup
- **THEN** the app reveals and focuses the canonical guide and makes no new connection or readiness request

#### Scenario: An editor opens the same empty inbox
- **WHEN** the selected workspace permits reads but not setup administration
- **THEN** the screen explains who can verify setup and does not clone refresh or the setup control
