## ADDED Requirements
### Requirement: Local workspace tools
The workspace SHALL make the source and delivery status explicit when processing user content.
#### Scenario: Review imported mentions
- **WHEN** the user filters imported records by keyword
- **THEN** results identify matched records without claiming live coverage
#### Scenario: Export a page
- **WHEN** the user exports bio links
- **THEN** the file contains reviewed links and the app does not publish it automatically
