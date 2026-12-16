## ADDED Requirements
### Requirement: Keep local takeover visibly simulated and durable
Local inbox controls SHALL distinguish a test from live automation and show only persisted changes.
#### Scenario: Storage rejects the test
- **WHEN** taking or releasing a test handoff fails to save
- **THEN** the previous button, thread, list and stored state remain intact with an inline retry message.
#### Scenario: Retry succeeds
- **WHEN** the test successfully saves
- **THEN** its simulated state survives reload without any provider action.
