## ADDED Requirements

### Requirement: Canonical editing and backup controls
The app SHALL route the user to a single editing or export control rather than cloning it into another surface.

#### Scenario: A stalled sync needs a backup
- **WHEN** the user selects backup tools from sync recovery
- **THEN** the existing backup area receives focus and an export begins only if the user activates Export backup

### Requirement: Relevant routes near the task
Context links SHALL open the relevant existing screen or disclose the target without mutating user data.

#### Scenario: Search for suggested posting times
- **WHEN** a user selects suggested posting times from workspace search
- **THEN** the existing guidance opens and receives focus

### Requirement: Optional sidebar tools share a group
Campaigns and Sites SHALL have a common sidebar group without combining their content or routes.

#### Scenario: A bookmarked Sites page is opened
- **WHEN** a user opens or reloads Sites directly
- **THEN** the More tools group opens and Sites is indicated as current
