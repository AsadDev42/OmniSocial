## ADDED Requirements

### Requirement: CSV duplicate detection follows the scheduled instant
Personal CSV import SHALL recognize the same caption on the same platform and account at an equivalent unambiguous timestamp.

#### Scenario: Same instant across two zones
- **WHEN** an existing post and CSV row have the same caption and account, one entered in UTC and one in another zone for the same instant
- **THEN** the incoming row is reported as a duplicate
- **AND** the same caption at another time or on a different account remains importable
