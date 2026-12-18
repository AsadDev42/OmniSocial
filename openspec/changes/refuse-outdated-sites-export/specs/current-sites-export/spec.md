## ADDED Requirements

### Requirement: Refuse obsolete HTML and ZIP downloads
Sites and Funnels SHALL compare the saved collection with the editor snapshot before producing an export.

#### Scenario: The same page survives another tab's change
- **WHEN** a second tab saves a newer order or page content
- **THEN** the old tab downloads nothing and advises reloading without changing the editor

#### Scenario: A deleted selected item
- **WHEN** the selected project or page no longer exists
- **THEN** the exact selection recovery is kept and no other project is exported instead
