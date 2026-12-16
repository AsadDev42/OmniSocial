## ADDED Requirements

### Requirement: Browser preflight for existing WhatsApp actions
The backend SHALL accept a POST preflight from a configured origin with approved headers for the existing assignment, takeover and reply routes on a well-formed conversation. It SHALL reject other origins, unsupported methods and unregistered routes. A preflight SHALL never invoke the action or its companion.

#### Scenario: Allowed browser preflights a supported action
- **WHEN** an allowlisted origin sends OPTIONS for assignment, takeover or reply using POST and approved headers
- **THEN** the backend returns the preflight response without invoking any action
- **AND** an unlisted origin, unsupported HTTP method, malformed conversation path or unapproved header is rejected
