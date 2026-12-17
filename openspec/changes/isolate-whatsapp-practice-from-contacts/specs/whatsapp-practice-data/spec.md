## ADDED Requirements

### Requirement: WhatsApp Practice never adds business contacts
The app SHALL NOT create a CRM record from a WhatsApp Practice thread via either its thread button or Contacts' bulk sync. Users MAY still keep practice data and export normal Contacts records separately.

#### Scenario: A person rehearses with a fictional thread
- **WHEN** they open a test conversation, then go to Contacts and run the existing Inbox/Outreach sync
- **THEN** the practice identity and message do not appear in Contacts or its CSV export
- **AND** prior Contacts remain unchanged

#### Scenario: An authorized user works with a business record
- **WHEN** a person imports a real manually logged Inbox record or explicitly saves the exact current shared provider conversation
- **THEN** the existing legitimate contact path still works
- **AND** rehearsal does not send anything to a provider or share it with a workspace
