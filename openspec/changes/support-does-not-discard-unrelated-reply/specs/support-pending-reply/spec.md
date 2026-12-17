## ADDED Requirements

### Requirement: Unrelated Support actions do not discard unsent reply text
A success receipt for a submitted Support request SHALL NOT discard unsent text in another open record. Starting or changing a reply while a history read is pending SHALL NOT silently erase it. Text remains only in the authorized open dialog.

#### Scenario: Save a new request while another record has an unsent reply
- **WHEN** the user saves an independent request while another record's reply editor contains unsent text
- **THEN** the new request is confirmed to the user
- **AND** the exact other reply remains open, editable and unsent until deliberately saved or discarded

#### Scenario: Type while a refresh is pending
- **WHEN** an authorized user starts typing after refreshing records, then the read finishes
- **THEN** the new text remains in the original editor
- **AND** refresh does not create a reply or change a record

#### Scenario: Access is withdrawn
- **WHEN** session or required staff access no longer holds
- **THEN** no delayed response restores earlier private records or reply UI
