## ADDED Requirements

### Requirement: Current saved Inbox reply copy

Manual Inbox SHALL copy a saved reply only if the visible Inbox snapshot still matches readable persisted records.

#### Scenario: Another tab revises the reply

- **WHEN** another tab saves a newer version before the visitor clicks Copy reply
- **THEN** the clipboard remains unchanged and the visitor is prompted to reload and reopen the message
- **AND** the current reply can be copied after reload without recording a delivery

#### Scenario: The saved record cannot be checked

- **WHEN** storage cannot be checked at the point of copying
- **THEN** the clipboard remains unchanged and no send state changes
