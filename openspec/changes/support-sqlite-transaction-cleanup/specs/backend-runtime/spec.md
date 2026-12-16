## ADDED Requirements

### Requirement: Cleanup on the supported SQLite runtime floor

A rejected write SHALL clean up its transaction on Node 22.13 as well as on runtimes with the SQLite transaction state property.

#### Scenario: The previous request declined a stale invitation
- **WHEN** a request does not commit the transaction on a supported runtime
- **THEN** release it and let the next authorized operation complete without an internal error.
