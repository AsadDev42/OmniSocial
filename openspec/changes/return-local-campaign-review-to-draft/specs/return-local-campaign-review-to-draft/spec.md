## ADDED Requirements

### Requirement: Correct a campaign awaiting local review
Campaigns SHALL let the user return an exact pending local review to Draft without creating another record.

#### Scenario: Return and revise the exact campaign
- **WHEN** the pending campaign is returned to Draft
- **THEN** its content and recorded results remain intact
- **AND** the user can edit and resubmit it using the existing workflow

#### Scenario: Another tab has decided or storage rejects the write
- **WHEN** the saved campaign list has changed or cannot be written
- **THEN** the existing saved state remains untouched
- **AND** the app does not report a successful return
