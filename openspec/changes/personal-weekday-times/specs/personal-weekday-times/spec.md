## ADDED Requirements

### Requirement: A Personal schedule can vary by posting day
Settings SHALL allow a selected weekday to replace an account's usual time set. The Composer SHALL use that day's time set in the selected draft time zone.

#### Scenario: A weekday has a custom list
- **WHEN** an operator requests the next queue time on a day with its own times
- **THEN** only future valid unoccupied times in that list are eligible on that day
- **AND** no existing date, status or other account schedule changes

#### Scenario: A day has no override
- **WHEN** the operator leaves an eligible day blank, clears it or opens an older account schedule
- **THEN** the account's usual times apply on that day
- **AND** unselected days remain excluded and Team continues to use the browser default

#### Scenario: Recovery and validation
- **WHEN** an operator saves, reloads and restores a Personal backup
- **THEN** each selected day's normalized custom times survive
- **AND** invalid lists or failed writes do not overwrite the last good schedule
