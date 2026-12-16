## ADDED Requirements

### Requirement: Confirm local assignee removal
Team SHALL confirm the identity and impact of removing a local assignee before changing the browser roster or assigned posts. Cancel SHALL leave both unchanged. Confirmation and Undo SHALL preserve unrelated records and SHALL NOT change workspace access.

#### Scenario: The assignee has posts on this device
- **WHEN** an operator chooses Remove for a local assignee
- **THEN** the confirmation names the person and number of posts that will become unassigned
- **AND** the operator may cancel, confirm the removal, or undo a completed removal
