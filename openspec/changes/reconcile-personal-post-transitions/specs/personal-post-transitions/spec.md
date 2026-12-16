## ADDED Requirements

### Requirement: Targeted cache writes for post scope changes
Applying a hosted post's scope change SHALL preserve unrelated Personal posts, assignments and draft fields.

#### Scenario: A different Personal post changed in another tab
- **WHEN** a scope change is confirmed from Composer or learned during Team refresh
- **THEN** only the matched record and its applicable assignment may change in storage

#### Scenario: The moved record itself changed
- **WHEN** the browser detects a change to the source before or during the server request
- **THEN** the browser preserves the current local record and states whether the server already saved the move

#### Scenario: Local cache write fails after server success
- **WHEN** the confirmed server result cannot be cached
- **THEN** the Composer keeps the form and an available retry only reconciles browser storage
