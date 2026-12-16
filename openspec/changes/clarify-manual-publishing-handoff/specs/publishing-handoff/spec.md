## ADDED Requirements

### Requirement: Honest publishing handoff

The guide SHALL link to the current account setup form and distinguish copying a post from recording or verifying its publication.

#### Scenario: Visitor chooses provider setup

- **WHEN** a visitor opens the account setup action from the Publishing guide
- **THEN** the existing Account and sync form is available without connecting a provider or writing user data

#### Scenario: Operator opens a synced Personal Ready post

- **WHEN** an operator reviews a synced Personal Ready post in Queue
- **THEN** they can read delivery activity for that exact server post
- **AND** the Queue does not offer browser-only manual recording for that synced post

#### Scenario: Operator prepares a browser-only post

- **WHEN** an operator prepares a browser-only Ready post
- **THEN** the original copy and manual recording controls remain available
