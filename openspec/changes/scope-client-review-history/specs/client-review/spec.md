## ADDED Requirements

### Requirement: Exact authorized client-review history
Queue SHALL list the link metadata first, then load a dated history only when an authorized user opens a specific link. Client decisions SHALL remain tied to that link’s version.

#### Scenario: A manager reviews feedback
- **WHEN** an authorized operator opens one review link
- **THEN** the app SHALL load only that history and show its dated responses in the existing Queue
- **AND** closing it or navigating away SHALL clear its body from the view

#### Scenario: Team access is revoked
- **WHEN** the issuer no longer has an authorized workspace role
- **THEN** the API SHALL deny that Team link’s history or revocation and exclude it from lists and the caller's share export
- **AND** unrelated Personal links remain accessible to their own owner

#### Scenario: A post is moved to a different workspace
- **WHEN** an authorized operator moves a previously shared post
- **THEN** history SHALL remain tied to the original scope
- **AND** destination workspace details and comments SHALL not appear in the source history or vice versa

#### Scenario: An older link does not prove its original scope
- **WHEN** the upgraded backend cannot verify the original link scope
- **THEN** records and comments SHALL remain stored but SHALL not be served through a public link or internal timeline
- **AND** the older link SHALL not block an authorized replacement
