## ADDED Requirements

### Requirement: Personal backups carry content ideas

The Personal backup SHALL include a saved Ideas board's IDs, titles, channel tags, notes, stages, and timestamps. Import SHALL validate IDs, uniqueness, allowed stages and field bounds, and SHALL not write if the incoming category is invalid or the browser copy changed.

#### Scenario: Transfer an Ideas board without scheduling anything
- **WHEN** the user exports their Personal backup and confirms restoring its valid ideas
- **THEN** the ideas reappear in the same stages with their notes and channel tags, without creating or scheduling a post

#### Scenario: Protect edits made in another tab
- **WHEN** another tab saves a new idea after the current tab opened
- **THEN** a stale restore is blocked without replacing that idea
