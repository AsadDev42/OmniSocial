## ADDED Requirements

### Requirement: Local DM drafts save only on confirmed writes

The Flow Builder SHALL preserve visible edits on a failed write and SHALL not treat a preview as a save.

#### Scenario: Storage fails or another tab saves first
- **WHEN** a user saves a flow and storage fails or the saved playbook changed in another tab
- **THEN** the visible edits remain and a recoverable error replaces the success message

#### Scenario: Operator tests or resets
- **WHEN** a provider test runs without an explicit save
- **THEN** saved settings remain unchanged
- **WHEN** the operator cancels reset or removal
- **THEN** saved custom flows remain unchanged

#### Scenario: No more saved-flow slots
- **WHEN** the local collection already contains 30 flows
- **THEN** the builder declines to add another and preserves all existing drafts
