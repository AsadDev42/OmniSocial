## ADDED Requirements

### Requirement: Manual contact handoff confirms local persistence
Manual Inbox and Brand outreach SHALL confirm a Save to Contacts action only after the contact is saved to this browser's Contacts.

#### Scenario: Browser accepts the write
- **WHEN** the operator saves a manually logged contact
- **THEN** the contact is available after reload, without any message being sent

#### Scenario: Browser cannot safely store the contact
- **WHEN** storage rejects the write, the contact list cannot be read, or adding the contact would drop an existing contact
- **THEN** the original data and source record are preserved and the operator sees a recovery message instead of a success confirmation.
