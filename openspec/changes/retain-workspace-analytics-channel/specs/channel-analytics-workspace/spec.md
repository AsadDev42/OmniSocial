## ADDED Requirements

### Requirement: Keep the exact selected channel until the context changes
Workspace Analytics SHALL retain an explicitly selected eligible sync channel across saved-metrics reloads, reporting period changes and a completed sync while the workspace and authenticated session match. It SHALL NOT use the first available channel in place of a removed or changed selection.

#### Scenario: Two channels with the same handle on different networks
- **WHEN** an editor or manager chooses the second network and changes the period, reloads saved data, or syncs the selected channel
- **THEN** the same exact channel remains selected and its next explicit sync uses its own connection ID and the active workspace

#### Scenario: Unavailable channel or new workspace
- **WHEN** the chosen connection is unavailable or its displayed account changes
- **THEN** the existing button cannot sync a different account without a new explicit choice
- **AND** when the workspace or session changes, the previous choice does not carry over
- **AND** a fresh view with multiple available channels requires an explicit choice, while an unambiguous single available channel may be selected initially

#### Scenario: Saved workspace metrics or Personal Analytics
- **WHEN** the operator changes only the sync destination
- **THEN** its selection alone does not fetch provider data, change Personal Analytics, or narrow the saved workspace export
