## ADDED Requirements

### Requirement: Find or add a contact from the directory
The Contacts view SHALL start with the saved directory without showing the add form or data-movement buttons. Add contact and the task search SHALL open the same form.

#### Scenario: Keep unsaved fields through a close
- **WHEN** the user opens Add contact, enters a name, and closes the form with Escape
- **THEN** focus returns to Add contact and opening the form again restores the typed name

#### Scenario: Keep entry visible after storage errors
- **WHEN** the browser cannot persist a submitted contact
- **THEN** the form stays open with the entered values and no success notice

### Requirement: Keep brand recording ahead of related navigation
Outreach SHALL show the record form and brand search before related-module links. Recording SHALL require the exact sending account and SHALL not send an external message.

#### Scenario: Record and find a sent message
- **WHEN** a local user records a brand with an explicit sender and reloads
- **THEN** the record remains searchable and Manual Inbox remains reachable with Back returning to Outreach
