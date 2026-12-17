## ADDED Requirements

### Requirement: Workspace Analytics displays only the selected period
The Workspace Analytics values, deltas and exports SHALL use a report for the selected workspace and selected date range. Unavailable metrics SHALL remain distinct from a measured zero.

#### Scenario: A delayed range change starts
- **WHEN** a user selects a new range and an exact report for it has not arrived
- **THEN** the panel shows which range is loading and does not display previous-range values or an export for them

#### Scenario: Rapid range changes return out of order
- **WHEN** an older request returns after a newer range is displayed
- **THEN** the result for the active range remains displayed

#### Scenario: The exact report fails to load
- **WHEN** a selected range request fails
- **THEN** the panel shows an error and permits a reload without displaying another range's measurements
