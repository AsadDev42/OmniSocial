## ADDED Requirements

### Requirement: Verified SQLite snapshot without replacement

An operator SHALL be able to create an integrity-checked point-in-time snapshot of an explicitly supplied OmniSocial SQLite file without altering its records or overwriting the destination.

#### Scenario: Committed WAL records are included
- **WHEN** the source contains committed but uncheckpointed records
- **THEN** the checked snapshot includes those records and excludes pending uncommitted writes.

#### Scenario: Output already exists or the supplied database is invalid
- **WHEN** the target path already exists or the source fails to open or validate
- **THEN** refuse the operation, preserve the target and do not publish a corrupt snapshot.
