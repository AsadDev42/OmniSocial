## ADDED Requirements

### Requirement: Retain public marketing presentation offline

After a successful online visit and service worker installation, the website SHALL reopen its existing cached marketing pages offline with its public redesign stylesheet and product screenshots when those assets were available.

#### Scenario: Connection is lost after setup
- **WHEN** a visitor uses the cached website in an offline browser
- **THEN** the design stylesheet and public product screenshots load from the offline cache

#### Scenario: Marketing asset unavailable at install
- **WHEN** an optional public screenshot or stylesheet is temporarily missing
- **THEN** the main offline shell still installs and local planning remains available
