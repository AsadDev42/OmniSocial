## ADDED Requirements

### Requirement: Show a verified approval rule in Team
Team SHALL show the selected workspace’s confirmed approval rule and shall not represent an unsupported or unconfirmed setting as Off.

#### Scenario: Owner enables the rule
- **WHEN** the confirmed owner enables two-person approval on a supported server
- **THEN** the tile shows Required after the workspace reload and other members see it without an edit action

#### Scenario: Server does not support the setting
- **WHEN** the workspace response omits the policy
- **THEN** the tile explains the backend update and offers no edit control
