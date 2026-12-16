## ADDED Requirements

### Requirement: Local planning is separate from delivery recommendations
The Platforms directory SHALL expose all destinations available to the local feed-preview planner when “Local post planning” is selected. The distinct “Manual handoff recommended” category SHALL cover only its recommended platforms, not imply that other drafts require a connection.

#### Scenario: No-connection visitor finds Instagram
- **WHEN** the visitor selects local post planning and searches for Instagram
- **THEN** its existing caption preview route remains available and opens with Instagram selected without connecting any provider.

#### Scenario: WhatsApp is not a local feed platform
- **WHEN** the visitor filters local post planning
- **THEN** WhatsApp is not shown within feed results and remains available through its separate messaging route when that category is selected.
