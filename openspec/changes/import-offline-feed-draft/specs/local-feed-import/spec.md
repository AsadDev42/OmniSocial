## ADDED Requirements

### Requirement: A local feed item can seed one Personal caption
Library SHALL preview eligible RSS 2.0 and Atom articles from a bounded local file and only copy the operator-selected item into a Personal caption after explicit confirmation.

#### Scenario: Confirm a single article
- **WHEN** the user selects a supported article and confirms the handoff
- **THEN** Compose opens with its title and URL as plain text, with the previous draft's non-caption fields intact, and Queue does not change

#### Scenario: Rejected import or stale draft
- **WHEN** the file is unsupported or unsafe, the operator cancels, or a newer draft or file selection replaces the reviewed state
- **THEN** no draft or Queue content changes and the importer fetches no URLs

#### Scenario: Offline scope
- **WHEN** the browser handles a local feed file
- **THEN** previews are transient and nothing is published, uploaded, fetched, or scheduled
