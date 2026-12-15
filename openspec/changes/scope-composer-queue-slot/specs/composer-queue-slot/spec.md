## ADDED Requirements

### Requirement: Next queue time respects the current workspace

Composer SHALL recommend a time for the current workspace, platform, and account without changing readiness or publishing a post.

#### Scenario: Same handle appears in Personal and Team
- **WHEN** the operator requests a queue time
- **THEN** other workspaces do not displace a time in the current workspace
- **AND** exact matching account conflicts are compared by actual instant across time zones

#### Scenario: Reopen an existing post
- **WHEN** an operator requests a slot while editing that post
- **THEN** the saved version of that same post does not displace its own time

#### Scenario: No account picked
- **WHEN** the Composer has no destination selected
- **THEN** the application asks for an account before suggesting a queue time
