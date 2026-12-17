## ADDED Requirements

### Requirement: Show focused controls during draft recovery

The workspace SHALL keep the focused Queue control and Caption reopened by keyboard Queue Edit visible when covered by an actionable notice.

#### Scenario: Recover a draft while its receipt is visible

- **WHEN** a keyboard user saves a Draft, opens Queue, and tabs to its Edit button while the save notice overlaps the control or the reopened Caption
- **THEN** the focused control scrolls clear, Enter opens the exact Draft, and the same notice and its action remain available.

#### Scenario: No relevant keyboard overlap

- **WHEN** the notice does not overlap the focused control, or the operator uses the pointer
- **THEN** this behavior does not scroll the interface.
