## ADDED Requirements

### Requirement: Open account access without guessing
The system SHALL open the exact platform and normalized handle in Connections from an Accounts row, without granting provider access or changing a draft.

#### Scenario: Same handle on different platforms
- **WHEN** two platforms share a handle and the operator opens one account's connection details
- **THEN** only that account is shown and the current real state describes the next step
- **AND** browser Back, Forward and reload preserve which account was opened

#### Scenario: Local-only mark
- **WHEN** a visitor marks an unsaved handle in this browser
- **THEN** the visible record can be removed in Connections and is not treated as a saved account or verified connection
- **AND** canceling removal does not change the mark

#### Scenario: Read-only member
- **WHEN** a viewer opens account connection details in their workspace
- **THEN** status is visible and provider mutation controls are unavailable
