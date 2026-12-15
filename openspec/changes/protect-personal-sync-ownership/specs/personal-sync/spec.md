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

### Requirement: Saved social accounts follow the personal sync owner
Ownership checks SHALL count explicitly saved account choices as well as posts
and analytics. A confirmed personal download SHALL replace account choices
when the server supplies that category and persist them with their notes.
It SHALL NOT treat the saved account as a verified provider connection.

#### Scenario: The previous browser account saved only a social handle
- **WHEN** a different server account signs in and the browser only contains a saved social account
- **THEN** the record still requires ownership review and automatic upload does not start

#### Scenario: Restore the server's account list
- **WHEN** the user confirms a valid snapshot containing a social account list
- **THEN** the restored handles and notes appear immediately and after reload
- **AND** account-specific labels or profile URLs from a different owner are not carried over
- **AND** missing connection verification is not replaced with a Connected badge

#### Scenario: Older server omits data during an account switch
- **WHEN** a known ownership mismatch exists and the server omits a personal sync category
- **THEN** no local categories are replaced or implicitly reassigned
