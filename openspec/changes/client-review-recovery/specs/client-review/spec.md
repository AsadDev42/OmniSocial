## ADDED Requirements
### Requirement: Recover from transient review read failures
The review UI SHALL distinguish a missing link from a temporary read failure and retry only the read.
#### Scenario: Review server temporarily fails
- **WHEN** the review cannot be loaded temporarily
- **THEN** the reviewer can retry without changing the link or submitting a decision.
#### Scenario: A saved decision fails to refresh
- **WHEN** the server confirms a decision and the following read fails
- **THEN** the app confirms the saved decision and offers read-only retry.
