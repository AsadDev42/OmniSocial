## ADDED Requirements

### Requirement: Rehearse API startup without the scheduler

The production entry point SHALL support an explicitly off scheduler mode while keeping API and storage available.

#### Scenario: Worker off
- **WHEN** an operator starts the API with `OMNI_SCHEDULER_MODE=off`
- **THEN** health shows the worker mode and no periodic publishing or token refresh starts.

#### Scenario: Normal startup
- **WHEN** the mode is absent or active
- **THEN** the existing scheduling loop starts after the listener opens.

#### Scenario: Unsupported mode
- **WHEN** any other nonempty mode is configured
- **THEN** startup fails before opening or creating the SQLite file.
