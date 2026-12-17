## ADDED Requirements

### Requirement: Export saved metrics for the exact workspace
The browser SHALL offer one workspace CSV action for an already-loaded workspace summary. The export SHALL preserve the selected period, workspace, account rows, and source type. Unknown metrics SHALL remain blank and provider text SHALL be spreadsheet-safe.

#### Scenario: Download a populated report
- **WHEN** the user downloads the current verified workspace summary
- **THEN** the CSV contains its saved channel metrics, the matching period, and no Personal or ad rows, without calling a provider

#### Scenario: Empty or stale report
- **WHEN** no saved rows are available or the session, workspace, or period changes
- **THEN** the action cannot export another workspace's prior data
