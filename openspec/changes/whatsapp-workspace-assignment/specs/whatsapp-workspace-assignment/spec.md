## ADDED Requirements

### Requirement: Assign shared WhatsApp conversations by active workspace membership

The application SHALL use a stable, server-validated active workspace member identifier for a new hosted Inbox assignment, excluding viewers and invited or removed memberships. The browser's local roster MUST NOT be used for hosted options.

#### Scenario: Owner assigns an active Editor

- **WHEN** the owner assigns a conversation to an eligible editor in their workspace
- **THEN** the editor finds the same conversation under Mine in an independent session after reload

#### Scenario: Directory unavailable

- **WHEN** the authenticated teammate directory could not be verified
- **THEN** the assignment control explains that the directory is unavailable and offers a retry without inventing options

#### Scenario: Legacy assignment has no member identifier

- **WHEN** the conversation only carries a historical label
- **THEN** the label remains readable without being counted as an active teammate's assignment
