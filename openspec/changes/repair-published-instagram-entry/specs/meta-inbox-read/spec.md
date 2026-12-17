## ADDED Requirements
### Requirement: Reachable and accurately scoped Instagram inbox entry
The product SHALL let an approved origin submit supported Instagram authorization starts and preserve the exact signed conversation identity without changing account scope.

#### Scenario: Cross-origin start checks
- **WHEN** the allowlisted website asks to POST a supported Instagram OAuth start
- **THEN** preflight permits the exact start route but rejects unlisted origins, unsupported methods and unimplemented chooser paths

#### Scenario: Long reference and provider-specific recovery
- **WHEN** an eligible Instagram connection has a valid long conversation ID
- **THEN** the same complete ID is used to match the opened conversation
- **AND** missing Instagram permission tells the reader to reconnect with Instagram Login, not Facebook
