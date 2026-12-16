## ADDED Requirements

### Requirement: Accounts has one draft-identity creation entry
The Social accounts directory SHALL present one Add account action that opens a single editor with all supported platform choices and the optional exact profile URL. This action SHALL NOT grant provider access.

#### Scenario: Cancel or correct an invalid entry
- **WHEN** an operator cancels, provides an invalid account identity, or storage cannot save
- **THEN** cancellation leaves the directory unchanged and restores focus
- **AND** validation or write failure keeps the entered values and a message in the open editor

#### Scenario: Save an account in a filtered directory
- **WHEN** the operator saves a valid account while the directory is filtered
- **THEN** they can see the newly saved row, open Connection details for its exact platform and handle, and find that account again after reload

#### Scenario: Preserve contextual account creation
- **WHEN** the operator adds an account while drafting a post or recording a message
- **THEN** the relevant contextual control keeps the active draft or message and selects the saved identity there
