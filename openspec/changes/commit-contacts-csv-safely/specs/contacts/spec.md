## ADDED Requirements
### Requirement: Commit a Contacts CSV batch before reporting its outcome
Local Contacts SHALL NOT overwrite unreadable, already over-capacity, or observably changed existing records during a CSV import.
#### Scenario: Import cannot safely commit
- **WHEN** existing contacts cannot be read safely, the list is already over capacity, its saved bytes change while preparing the batch, or the final write fails
- **THEN** Contacts does not replace that stored list or report added and merged rows, and provides a clear next step.
#### Scenario: Import commits or skips new rows at capacity
- **WHEN** the browser saves the valid batch
- **THEN** the displayed added and merged counts correspond to the saved outcome, existing per-channel identity and opt-out behavior is preserved, and excess new rows are skipped without displacing a contact.
