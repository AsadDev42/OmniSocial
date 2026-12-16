## ADDED Requirements

### Requirement: Do not overwrite newer browser account directory data
The browser SHALL reject a local account edit or deletion if the account records it loaded have changed, including while a prompt is open.

#### Scenario: A second tab saved a newer account
- **WHEN** a second tab saves an account before or during the first tab's Edit or Delete
- **THEN** the first tab is asked to reload and none of the newer records are overwritten

#### Scenario: Account deletion affects saved notes
- **WHEN** an operator deletes a row and another tab has saved a newer note
- **THEN** the first tab does not write its stale notes or delete the row
