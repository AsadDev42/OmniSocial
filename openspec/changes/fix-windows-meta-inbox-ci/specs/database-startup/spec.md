## ADDED Requirements

### Requirement: Startup waits for brief database contention
The database opener SHALL configure its existing five-second busy timeout before WAL initialization or migrations, close its connection if initialization fails, and propagate failure without returning a partially initialized connection.

#### Scenario: Another process temporarily owns an exclusive lock
- **GIVEN** a disposable database is held exclusively by another process
- **WHEN** that process releases its lock within the configured wait interval
- **THEN** startup completes WAL initialization and schema migration
- **AND** the reply journal continues to reserve at most one unresolved exact reply across workers

#### Scenario: Restart test resources are released
- **WHEN** the reply-journal restart test finishes or an assertion fails
- **THEN** its open database handles are closed before its temporary directory is removed
