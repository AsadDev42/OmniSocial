## ADDED Requirements

### Requirement: Stable Calendar view and action context

The Calendar SHALL preserve the viewed civil date across Month and Week and SHALL not apply a pending schedule change from a previous visit.

#### Scenario: Switch Calendar density

- **WHEN** the user browses a different period and switches between Month and Week
- **THEN** the new view contains the active viewed date instead of jumping to today
- **AND** Today alone resets to the current Karachi date

#### Scenario: Leave during a date confirmation

- **WHEN** a user leaves Calendar while a date-change confirmation is pending
- **THEN** that confirmation cannot modify a draft or saved post after leaving or after returning via browser history
- **AND** the exact previous record and date remain unchanged

#### Scenario: Complete and undo a current move

- **WHEN** an eligible post date is explicitly moved without a stale confirmation
- **THEN** the existing ownership, schedule and status checks apply
- **AND** Undo can still restore the exact updated record in another view while its stored version remains current
