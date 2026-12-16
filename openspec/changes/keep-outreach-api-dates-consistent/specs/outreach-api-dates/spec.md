## ADDED Requirements

### Requirement: Consistent Personal Outreach dates after REST updates

The authenticated Outreach API SHALL update the date fields describing the same tracked event together, keeping unrelated saved fields unchanged when omitted.

#### Scenario: Correct only the sent or active date

- **WHEN** a Personal Outreach owner supplies only a valid initial message date or only a valid active follow-up date
- **THEN** its history entry and any other mirror of that event reflect the corrected date
- **AND** unrelated events on that record remain unchanged

#### Scenario: Record a new status date

- **WHEN** the owner changes to a status without supplying its date
- **THEN** a recorded date for that status is retained, or the current Karachi date is used for a new event
- **AND** the API does not send a message

#### Scenario: Reject invalid input without changing the record

- **WHEN** explicitly supplied representations conflict or the resulting chronology is invalid
- **THEN** the API rejects the request and does not change the stored record
- **AND** existing do-not-contact rules remain in effect
