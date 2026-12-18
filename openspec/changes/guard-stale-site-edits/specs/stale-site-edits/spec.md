## ADDED Requirements

### Requirement: Reject changes from an out-of-date Sites editor
The editor SHALL check the saved collection before writing and SHALL NOT replace newer saved work from an out-of-date view.

#### Scenario: Another tab changes the collection
- **WHEN** the user edits a page or confirms removal from an out-of-date editor
- **THEN** the latest saved collection remains unchanged
- **AND** the app explains that the tab must reload and keeps the unsaved typed edit visible until the user leaves or reloads

#### Scenario: Another screen only lists project destinations
- **WHEN** Campaigns reads Sites destinations
- **THEN** the visible editor retains its loaded comparison state
