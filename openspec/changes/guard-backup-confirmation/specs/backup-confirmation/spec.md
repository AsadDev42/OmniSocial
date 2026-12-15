## ADDED Requirements

### Requirement: Backup confirmation must describe and protect its write scope
Restore SHALL name the module categories it will replace, SHALL refuse confirmation after concurrent observed browser-data changes, and SHALL keep unlisted categories unchanged.

#### Scenario: Contacts changes in another tab
- **WHEN** a Contacts backup is being confirmed and another tab saves newer Contacts
- **THEN** nothing from the backup is applied and the operator can review the file again.

#### Scenario: Partial backup
- **WHEN** a backup contains Contacts and no bio links
- **THEN** Contacts are restored after confirmation without touching bio links, even if they are newer than this tab's in-memory copy.
