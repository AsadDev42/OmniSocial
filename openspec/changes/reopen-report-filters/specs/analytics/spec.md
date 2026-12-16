## ADDED Requirements
### Requirement: Reopen report filters
Analytics SHALL let a user reopen a cancelled account or date picker immediately.
#### Scenario: Reopen after cancellation
- **WHEN** a user closes and reopens a report picker before its close event has fired
- **THEN** the new picker opens with the last applied values and retains focus
