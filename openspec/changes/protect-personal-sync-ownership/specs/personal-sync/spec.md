## ADDED Requirements

### Requirement: Personal sync keeps local ownership explicit
Server settings SHALL provide one Download server data action. It SHALL allow
backup before replacing mismatched or unclaimed local data. An upload under a
known mismatched account SHALL NOT begin before explicit local ownership
confirmation.

#### Scenario: Switching to an account with unrelated local data
- **WHEN** a signed-in account differs from the recorded owner of the local records
- **THEN** the settings warning exposes local backup, ownership confirmation, and clear actions without duplicating Download server data
- **AND** choosing Upload local data does not start a sync write

#### Scenario: Download fails or the user cancels replacement
- **WHEN** a download cannot complete, or the replacement confirmation is canceled
- **THEN** the existing local records are unchanged
- **AND** the local backup remains available when an ownership warning applies

#### Scenario: Confirm local ownership
- **WHEN** the user explicitly confirms ownership for the still-current account
- **THEN** only the ownership marker changes; no data is uploaded or replaced
