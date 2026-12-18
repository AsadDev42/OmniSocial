## ADDED Requirements

### Requirement: Required exact workspace reviews
Opted-in workspaces SHALL require two distinct active non-author approvals on the current saved post before final release.

#### Scenario: Mandatory approval before Ready
- **WHEN** the workspace requires two reviewers
- **THEN** an owner or admin may release only after two eligible approvals and no unresolved changes on that exact draft

#### Scenario: Approval becomes unavailable
- **WHEN** the saved revision changes or eligibility is no longer valid
- **THEN** the product shall require valid approvals again before dispatch and shall not claim a real publish
