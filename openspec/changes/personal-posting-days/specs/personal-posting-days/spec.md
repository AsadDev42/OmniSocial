## ADDED Requirements

### Requirement: Queue suggestions respect Personal posting days

A saved Personal account override SHALL allow one or more days of the week and SHALL use the draft's current time zone for those days.

#### Scenario: A posting day is excluded
- **WHEN** an account has selected days and the operator requests a queue time
- **THEN** Composer skips other days and chooses the first free valid time
- **AND** another account, Team, and existing scheduled posts are not changed

#### Scenario: An older override has no days
- **WHEN** an override was saved before posting days were available
- **THEN** all seven days remain eligible and are shown selected

#### Scenario: Save or restore
- **WHEN** no day is selected or an imported weekday value is malformed
- **THEN** an invalid restriction is not saved
- **AND** valid selected days survive reload and Personal backup restore
