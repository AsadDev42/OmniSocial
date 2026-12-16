## ADDED Requirements

### Requirement: Queue review decisions apply only to the reviewed revision
A Team Queue Approve or Request changes SHALL include its observed server version. Inside the decision transaction, the server SHALL recheck authorization, review status and that exact version. A stale or missing version SHALL NOT change the post, audit history or approval, and SHALL direct the operator to reload and review.

#### Scenario: An editor saves a different caption while approval is open
- **WHEN** an admin confirms the approval shown before an editor changed the post
- **THEN** the revised caption and schedule stay in review without recording an approval

#### Scenario: A refreshed reviewer decides the new revision
- **WHEN** an authorized reviewer reads the current post and confirms the newly observed version
- **THEN** only that post becomes Ready or returns to Draft with the requested changes
