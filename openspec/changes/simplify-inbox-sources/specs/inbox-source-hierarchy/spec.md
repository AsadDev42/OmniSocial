## ADDED Requirements

### Requirement: Manual Inbox shows its manual task before optional providers

The system SHALL show manual search and messages by default without separate connected-source panels above them. One secondary disclosure SHALL reveal separately labeled Meta, YouTube and WhatsApp entry points without automatically checking provider accounts, pulling comments, or sending replies.

#### Scenario: Read a manual message with no connections

- **WHEN** a user enters the Manual inbox in the local planner
- **THEN** search and manual results are available without expanding a source tool or signing in
- **AND** the source choices are closed until the user explicitly reveals them

#### Scenario: Move from source choices into the manual capture or reader

- **WHEN** a user opens the manual capture form or a stored manual message
- **THEN** the source disclosure closes without changing the manual record or provider configuration
