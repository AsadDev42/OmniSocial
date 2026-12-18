## ADDED Requirements

### Requirement: Comments has its own workspace page
The sidebar and mobile menu SHALL present Comments separately from Inbox and WhatsApp, with provider limitations visible.

#### Scenario: Navigate to Comments independently
- **WHEN** a user activates Comments or loads its address
- **THEN** the app opens Comments without opening the personal Manual inbox
- **AND** opening the page performs no provider request

#### Scenario: Separate reporting and source profile routes
- **WHEN** a user needs reporting or profile changes from Inbox
- **THEN** they can find Analytics and Accounts without editing a provider profile in OmniSocial
