# publishing-status Specification

## Purpose
Keep the publishing status contract consistent from Compose to API to SQLite, and distinguish readiness from actual publication.

## Requirements

### Requirement: Publishing status vocabulary stays aligned
Compose, posts API input validation, and SQLite SHALL share the status values draft, review, ready, and posted.

#### Scenario: One layer changes its accepted statuses
- **WHEN** any one layer removes, renames, or adds a publishing status without an agreed spec update
- **THEN** the consistency test reports the mismatched layer

### Requirement: Ready does not confirm publication
The Queue SHALL explain that a Ready status is not confirmation of publication.

#### Scenario: A user reads the Ready status
- **WHEN** the user opens the Queue and sees Ready
- **THEN** the interface states that Ready does not mean published
