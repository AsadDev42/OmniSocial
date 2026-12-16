## ADDED Requirements

### Requirement: Client feedback describes the specific deliverable the client saw
New feedback-only share links SHALL bind to the reviewed workspace, destination, effective caption, first comment, media, post type, schedule and private Carousel revision, not to its queue state or internal notes. Signed-in staff permissions and the client's no-login link must not change.

#### Scenario: Same deliverable moves to Ready
- **WHEN** an authorized admin approves the same deliverable
- **THEN** the link remains current and client feedback does not change the post state

#### Scenario: Deliverable has changed
- **WHEN** content or delivery settings no longer match the new link's fingerprint
- **THEN** the client is prompted to get a new link without seeing updated content or posting feedback on the old link
- **AND** authorized staff see the saved responses marked as earlier-version feedback

#### Scenario: Link revoked or expired
- **WHEN** a link is revoked or expired
- **THEN** it discloses no post, comments or ready state
