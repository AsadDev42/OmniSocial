## ADDED Requirements
### Requirement: Anonymous review reflects access
A valid client link SHALL show its known expiry and feedback policy.
#### Scenario: Feedback only
- **WHEN** a client approves a feedback-only review
- **THEN** the owner sees the feedback while the queue remains in review
#### Scenario: Access expires or is revoked
- **WHEN** a reviewer reloads or submits to an unavailable link
- **THEN** remove caption, comments and decision controls and explain how to request a new link
