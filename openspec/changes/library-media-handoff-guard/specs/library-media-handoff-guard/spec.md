## ADDED Requirements

### Requirement: Exact Library media handoff
The Library media link action SHALL only mutate the Compose draft that was reviewed.

#### Scenario: Another tab saves during media replacement
- **WHEN** the user confirms a replacement after another tab saves a different Personal draft
- **THEN** the visible attachment and stored draft remain unchanged by that confirmation

#### Scenario: Browser storage refuses a link-only draft
- **WHEN** the link is attached but its draft cannot be persisted
- **THEN** the app restores the previous attachment and explains that the link was not saved
