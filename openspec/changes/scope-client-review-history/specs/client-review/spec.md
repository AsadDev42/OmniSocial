## ADDED Requirements

### Requirement: Exact authorized client-review history
Queue SHALL list the link metadata first, then load a dated history only when an authorized user opens a specific link. Client decisions SHALL remain tied to that link’s version.

#### Scenario: A manager reviews feedback
- **WHEN** an authorized operator opens one review link
- **THEN** the app SHALL load only that history and show its dated responses in the existing Queue
- **AND** closing it or navigating away SHALL clear its body from the view

#### Scenario: A keyboard user retries a failed read
- **WHEN** an authorized operator activates Try again inside an open review history
- **THEN** the app SHALL keep focus on that exact history disclosure when its old retry control is replaced
- **AND** neither a failure nor a retry SHALL mark feedback as read before a valid response

#### Scenario: Team access is revoked
- **WHEN** the issuer no longer has an authorized workspace role
- **THEN** the API SHALL deny that Team link’s history or revocation and exclude it from lists and the caller's share export
- **AND** unrelated Personal links remain accessible to their own owner
- **AND** if the app replaces a focused review with an unavailable message, focus SHALL move to that message without moving focus from outside the review

#### Scenario: A post is moved to a different workspace
- **WHEN** an authorized operator moves a previously shared post
- **THEN** history SHALL remain tied to the original scope
- **AND** destination workspace details and comments SHALL not appear in the source history or vice versa

#### Scenario: An older link does not prove its original scope
- **WHEN** the upgraded backend cannot verify the original link scope
- **THEN** records and comments SHALL remain stored but SHALL not be served through a public link or internal timeline
- **AND** the older link SHALL not block an authorized replacement

### Requirement: Show inline guest notes in exact review history
The authorized Queue history SHALL count ordinary client feedback and inline notes on the exact link. Inline text and quotes SHALL only load when the authorized operator opens that link’s history. Original permissions, version labels and read tracking SHALL still apply without exposing the review token or changing a post’s status.

#### Scenario: The guest leaves an anchored note
- **WHEN** the guest submits an inline note and an authorized operator refreshes that Team link
- **THEN** its response count includes the note and its history shows the quote, note and date
- **AND** another link for the same post does not inherit that note
