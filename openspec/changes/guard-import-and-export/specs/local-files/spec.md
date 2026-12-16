## ADDED Requirements
### Requirement: Reliable local file actions
The browser SHALL preserve newer contact edits and keep the Sites ZIP download reachable.
#### Scenario: Contacts change during file read
- **WHEN** another edit lands between file selection and import
- **THEN** the batch is refused and the newer data remains intact
#### Scenario: Export a funnel
- **WHEN** the user scrolls to the project download action and clicks
- **THEN** the project archive downloads
