## ADDED Requirements

### Requirement: Preserve a Personal Inbox reply until its save succeeds

The Manual Inbox SHALL retain typed reply text in its editor when it cannot safely save. It SHALL not overwrite records from a newer browser snapshot.

#### Scenario: Temporary browser storage failure

- **WHEN** Save draft is rejected because storage is full or unavailable
- **THEN** the reply editor remains open with its exact text and an actionable error
- **AND** neither the saved message nor a provider's inbox is modified

#### Scenario: Another tab has saved newer Inbox records

- **WHEN** the open reply's Inbox snapshot is no longer current
- **THEN** there is no stale-list write and the user can copy the text before reloading

#### Scenario: Browser owner or active message changes

- **WHEN** a different account or message is current
- **THEN** the pending text cannot be applied to that record or exposed to a different account
