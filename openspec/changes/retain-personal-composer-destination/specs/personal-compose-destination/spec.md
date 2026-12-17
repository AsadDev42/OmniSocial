## ADDED Requirements

### Requirement: Keep a Personal post destination chosen before writing
The Personal composer SHALL preserve the intentionally selected primary platform and account before the caption is entered. Untouched defaults SHALL NOT create a working draft. Recovery SHALL keep an unavailable exact choice visibly unavailable instead of selecting another account.

#### Scenario: Return to a destination-only draft
- **WHEN** a user changes the Personal destination before writing and leaves or reloads the composer
- **THEN** the same platform and account are shown
- **AND** no Queue item is created

#### Scenario: The saved account is unavailable
- **WHEN** the exact chosen account is removed before the draft is reopened
- **THEN** the originally selected account is marked unavailable
- **AND** other accounts are not selected in its place

#### Scenario: Cancel or confirm discard
- **WHEN** the user cancels discarding a destination-only draft
- **THEN** the exact choices remain recoverable after reload
- **AND** confirming discard removes the recoverable draft without creating or editing a Queue item

#### Scenario: Transfer the working draft through a Personal backup
- **WHEN** a new-format Personal backup of an intentional destination is restored
- **THEN** the same platform and account are recoverable as a draft only
- **AND** a backup without that intent flag follows the prior content-based rule
