## ADDED Requirements

### Requirement: A personal manual log does not require a publishing connection
Manual Inbox SHALL allow a matching saved session to open and edit their personal browser log without a verified publishing channel. Sign-in from the Inbox SHALL return directly to that route. The log SHALL not imply live delivery or shared Team records.

#### Scenario: A signed-in user follows the Features link
- **WHEN** the user follows the website's Inbox link without a connected provider
- **THEN** they can add a local receiving account, log a message and reopen it after reloading
- **AND** Compose remains gated by its own connection requirements

#### Scenario: Another identity owns the browser data
- **WHEN** the saved session changes or the browser owner belongs to a different account
- **THEN** no Manual Inbox records are shown or changed
- **AND** the route explains how to reload or review browser ownership, even if a channel is connected
