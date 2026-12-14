## ADDED Requirements

### Requirement: Overview prioritizes actionable work
The Overview SHALL show the open queue and planning shortcuts before workspace totals, follow-ups and analytics without widening access to records.

#### Scenario: Work exists
- **WHEN** authorized records are available
- **THEN** Overview shows the open queue, allows opening the original post and filtered Planner, and links to due follow-ups and Analytics

#### Scenario: Work does not exist
- **WHEN** no open posts are available
- **THEN** Overview explains how to start or view posted records without inventing sample work

#### Scenario: Narrow content area
- **WHEN** the available content area cannot fit two panels
- **THEN** the Overview switches to one column in reading and keyboard order
