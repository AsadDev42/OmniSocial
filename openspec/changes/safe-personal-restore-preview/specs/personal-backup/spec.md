## ADDED Requirements

### Requirement: Restore must identify saved replacements
The Personal backup flow SHALL disclose the number of currently saved records replaced for every targeted collection and SHALL preserve newer records if the review is stale.

#### Scenario: Another tab saves before preview
- **WHEN** listed data has changed since the reviewing tab observed it
- **THEN** the app does not open a confirmation or write any data, and asks the operator to reload and review.

#### Scenario: Intentional fresh partial Restore
- **WHEN** a fresh review names the saved replacements and the operator confirms while that data stays current
- **THEN** only listed categories and their existing dependent records are restored; unlisted data stays intact.

#### Scenario: Saved draft changes during confirmation
- **WHEN** another tab saves a newer Personal draft while the Restore confirmation is open for a draft
- **THEN** the app refuses the import and keeps the newer draft.
