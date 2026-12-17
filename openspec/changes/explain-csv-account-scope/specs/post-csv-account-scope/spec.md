## ADDED Requirements

### Requirement: CSV review identifies a named account unavailable on the row's platform
The browser SHALL evaluate each named destination against the same platform-scoped choices as Compose. Canonical account aliases SHALL match without a warning; a handle available only on another network SHALL be shown as unavailable.

#### Scenario: Exact network mismatch in a mixed batch
- **WHEN** a CSV row names an Instagram-only account on a YouTube draft
- **THEN** that row names the unavailable destination and explains where to correct it before marking Ready
- **AND** confirmation saves the originally named Personal draft without substituting another account or scheduling it

#### Scenario: A matching handle uses a different case
- **WHEN** the same platform's valid handle differs only in case or an optional at sign
- **THEN** no unavailability warning is shown for that row, and existing duplicate detection still applies

#### Scenario: Preview or cancel a mixed batch
- **WHEN** the user previews or cancels a batch with bad, duplicate, Team or unavailable rows
- **THEN** no posts are added before confirmation, and only admitted rows are saved as Personal drafts after confirmation
