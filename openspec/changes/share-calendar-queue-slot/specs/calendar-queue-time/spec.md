## ADDED Requirements

### Requirement: Shared configured posting time

The system SHALL use the same next-slot rules in Calendar and Compose for the exact account, platform, workspace, and post time zone.

#### Scenario: An account has a reserved posting time

- **WHEN** the configured posting hours include a future instant reserved for this exact account and workspace
- **THEN** skip that instant even if the reservation uses a different time zone
- **AND** do not exclude a time used only by another account

#### Scenario: No open time in the search window

- **WHEN** no configured time is open today or over the next 14 days
- **THEN** keep the draft date, time, and status unchanged and explain the alternatives
