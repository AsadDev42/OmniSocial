## ADDED Requirements

### Requirement: Visible contacts CSV scope

The Contacts screen SHALL disclose the download scope and export only records matching its current search and stage filters.

#### Scenario: Export a filtered directory

- **WHEN** the user filters Contacts and downloads the CSV from List or Pipeline
- **THEN** the file contains only the matching records shown by the view, with the existing CSV columns
- **AND** the action downloads nothing if there are no matches or the stored directory has changed since the view was rendered
