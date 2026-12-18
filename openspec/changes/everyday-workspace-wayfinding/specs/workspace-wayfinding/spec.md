## ADDED Requirements

### Requirement: Action-oriented Overview
Overview SHALL identify useful post work without misrepresenting editorial state as verified delivery.

#### Scenario: Dated work and local drafts are present
- **WHEN** a user opens Overview with upcoming actionable posts and undated drafts
- **THEN** the actionable posts are discoverable first and the route respects Personal or Team scope

### Requirement: Mobile location guidance
The mobile workspace menu SHALL identify the current destination and keep all destinations reachable.

#### Scenario: A user returns to More from a secondary screen
- **WHEN** the user opens the mobile menu on a secondary screen
- **THEN** the current destination is discoverable and keyboard dismissal and history continue to work

### Requirement: Coherent account worklists
Account and connection rows SHALL present identity, status and actions without stacking decorative card chrome.

#### Scenario: Same handles are used on two platforms
- **WHEN** a user opens an account's connection details
- **THEN** the selected platform and handle resolve to that exact record
