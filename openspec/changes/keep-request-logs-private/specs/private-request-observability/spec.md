## ADDED Requirements

### Requirement: API request diagnostics contain only safe metadata

The API SHALL preserve request correlation without writing received URLs, request contents or raw error details to the general request logs.

#### Scenario: An ordinary route handles a request

- **WHEN** a request completes on a registered route with a static template string
- **THEN** the log label is that template
- **AND** the log retains the generated request ID, method, status and elapsed time

#### Scenario: A request has no registered route label

- **WHEN** a request completes with no registered string template
- **THEN** the log uses a fixed fallback, never the received path

#### Scenario: An unhandled server error is reported

- **WHEN** the API reports an unexpected failure
- **THEN** the diagnostic shows only the fixed failure label, generated request ID, method and safe route label
- **AND** the HTTP error body stays unchanged
