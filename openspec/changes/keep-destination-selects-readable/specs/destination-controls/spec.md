## ADDED Requirements

### Requirement: Queue and Compose keep destination labels readable

OmniSocial SHALL display the selected platform and workspace labels without overlap with the chevron or adjacent controls at the supported widths. Dynamically inserted Compose shortcuts SHALL NOT shrink the Platform selection to an unusable width.

#### Scenario: A narrow Compose has the quick platform choices

- **GIVEN** the shortcuts mount before the Platform field
- **WHEN** the operator chooses a long platform name such as Google Business Profile at 320 pixels
- **THEN** the Platform field has a complete row and the selected name is readable
- **AND** account controls and the helper remain available without horizontal page overflow

#### Scenario: A Queue gains extra filters on a desktop

- **GIVEN** the operator uses the Queue toolbar with Platform, Account, Workspace and Sort present
- **WHEN** the filters run out of horizontal space
- **THEN** filters wrap before clipping ordinary selected labels
- **AND** keyboard select and forced-color behavior still work
