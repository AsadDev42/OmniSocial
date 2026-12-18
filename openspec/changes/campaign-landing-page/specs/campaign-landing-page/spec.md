## ADDED Requirements

### Requirement: Record one campaign draft destination
Local Campaign drafts SHALL let the user record one internal site or funnel, or one external HTTPS landing page.

#### Scenario: External destination
- **WHEN** a user saves a campaign with a valid external HTTPS URL
- **THEN** the destination is visible and remains exact after reload
- **AND** the app does not visit the website or launch a campaign

#### Scenario: Invalid or omitted destination
- **WHEN** a nonempty external URL is invalid
- **THEN** the draft remains editable and unchanged on disk
- **AND** leaving the destination blank is still allowed for draft planning
