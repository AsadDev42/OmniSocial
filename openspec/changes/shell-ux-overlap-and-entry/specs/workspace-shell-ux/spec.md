## ADDED Requirements
### Requirement: Mobile shell preserves visible controls
The shared shell SHALL keep Search, language, Copilot, notifications and account controls reachable without overlap. Open menus and focus targets SHALL fit between the viewport boundaries and persistent navigation.
#### Scenario: Use mobile header and a workspace action
- **WHEN** a user opens a menu on a narrow device or focuses a main-content action
- **THEN** the menu does not overlap the header or bottom bar and the focused action is uncovered
### Requirement: Audit entry and outcome
Release UI checks SHALL exercise real navigation controls and task entry points and shall not treat deep-link rendering as proof of task access.
#### Scenario: A destination exists but is not reachable
- **WHEN** there is no visible usable action to reach a supported destination
- **THEN** the audit records a failed entry point even if the destination renders directly
