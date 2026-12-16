## ADDED Requirements

### Requirement: Explicit Wikimedia date lookup

The application SHALL send a lookup only after the user activates Load with a valid completed UTC day and SHALL use only the fixed Wikimedia Analytics API endpoint for English Wikipedia.

#### Scenario: Open the workspace or choose a date

- **WHEN** the user opens the view or changes the date without loading
- **THEN** the application sends no research request and removes stale results and export eligibility

#### Scenario: Load a completed UTC day

- **WHEN** the user activates Load with a valid completed UTC day
- **THEN** the application performs a credential-free public read without referrer or redirects and sends no workspace records

### Requirement: Exact results and export provenance

The application SHALL preserve provider ranks and page-view counts for the selected worldwide English Wikipedia UTC day, show the source and retrieval timestamp, and restrict CSV to the displayed eligible rows.

#### Scenario: Wikimedia returns valid ranked rows

- **WHEN** Wikimedia returns a valid snapshot for the selected project and day
- **THEN** the screen and CSV preserve the original ranks, including ties, counts, exact source URL, UTC data day and distinct retrieval timestamp without presenting figures as searches, country rankings, unique readers or novelty

#### Scenario: The source has no usable result or returns too late

- **WHEN** the source reports no data, fails, returns malformed or oversized data, or responds after the selected day changes
- **THEN** the application does not export or show stale or fabricated results and explains current failures without overwriting a newer result
