## ADDED Requirements

### Requirement: Analytics refuses stale records
Analytics SHALL compare browser storage with the saved record set the tab actually loaded or last saved before any replacement, manual edit, delete, undo or export. Another tab's records SHALL NOT be silently overwritten or shared as an outdated client report.

#### Scenario: An earlier tab changes an observation
- **WHEN** one tab opens a record and another tab saves a different observation
- **THEN** the earlier tab refuses the edit, keeps its unsaved form, and names the reload step

#### Scenario: Another tab changes storage during replacement review
- **WHEN** an operator confirms a replacement after another tab changes the records
- **THEN** the replacement is refused without overwriting either observation

#### Scenario: Export and print are out of date
- **WHEN** a tab holds older Analytics records
- **THEN** CSV and PDF preview are withheld; a preview open when the records change closes and its print copy is removed
