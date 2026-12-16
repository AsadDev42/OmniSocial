## ADDED Requirements

### Requirement: Preserve newer accounts from contextual Compose
The browser SHALL reject contextual Compose additions when the loaded account list or the target draft has changed, without changing the selected account or caption.

#### Scenario: Another tab adds an account
- **WHEN** a creator opens or completes contextual Add account using an older account list
- **THEN** the newer saved account remains untouched and the creator is told how to retry
- **AND** a successful fresh retry selects the new exact platform and handle on the existing draft
