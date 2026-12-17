## ADDED Requirements

### Requirement: Bind the current review to the exact carousel save
The system SHALL update only the authorized initiator's still-matching Queue review version after a confirmed Team carousel media replacement. Every previous Team review version and feedback-only guest link SHALL stay stale.

#### Scenario: A reviewer replaces an original and asks for changes
- **WHEN** the exact post remains in the same review and its previous review version matches the returned receipt
- **THEN** the reviewer may explicitly request changes against the committed replacement; the post is not approved or published

#### Scenario: A different copy has changed already
- **WHEN** another workspace edit, session change or old client link does not match the current review
- **THEN** do not adopt a new approval version or submit old feedback; require reviewing the refreshed post
