## ADDED Requirements

### Requirement: Operators can review visual lead destinations before exporting

The Sites editor SHALL expose the project’s active visual form destinations next to its download controls without submitting data, incorporating inactive variants, or promising delivery.

#### Scenario: A missing form destination is on a different page
- **WHEN** an operator creates a website on Home
- **THEN** the review identifies Contact’s disabled form and provides a direct path to its existing destination field
- **AND** intentionally downloading an incomplete draft remains possible

#### Scenario: A second form on an active funnel variant needs editing
- **WHEN** an operator switches variants or changes a destination
- **THEN** the review reflects the active variant and targets the exact block
- **AND** the downloaded HTML and project ZIP reflect the same active form states after a successful save and reload

#### Scenario: Address type and scope are explicit
- **WHEN** the project contains email, web, blank or invalid destinations, or a custom-code page
- **THEN** the review distinguishes email drafts, unverified web submissions and disabled forms, identifies custom pages as unchecked, and does not expose the destination addresses in the summary
- **AND** the review makes no requests to a destination and changes no Contacts

#### Scenario: A shortcut would edit a stale block or discard a failed save
- **WHEN** another tab changes the project after it was displayed or the editor cannot save before a cross-page jump
- **THEN** the review shortcut leaves the current screen and draft intact and shows a recovery message
