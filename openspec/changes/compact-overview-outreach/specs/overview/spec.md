## ADDED Requirements

### Requirement: Populated overview stays usable on a phone
Overview SHALL show wrapped, read-only Outreach summaries without duplicating editing controls or moving navigation off screen.

#### Scenario: Follow-ups due and recent activity
- **WHEN** a saved brand or sender has a long handle
- **THEN** the dashboard fits the current viewport, Compose and Calendar remain actionable and the brand opens in Outreach without changing history

#### Scenario: Review all due brands
- **WHEN** the user selects View due
- **THEN** Outreach shows all due brands within its existing list limits and excludes blocked brands
