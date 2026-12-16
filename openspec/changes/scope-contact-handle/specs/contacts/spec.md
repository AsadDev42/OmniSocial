## ADDED Requirements
### Requirement: Scope handle identity by channel
Local Contacts SHALL NOT treat a handle alone as a cross-channel identity.
#### Scenario: The same handle belongs to separate conversations
- **WHEN** a contact is saved with a matching handle on a different channel and no matching email or phone
- **THEN** a separate contact is created without changing the first contact's timeline, tags or opt-out state.
#### Scenario: The same contact is saved again
- **WHEN** the handle and channel match after normalization, or an exact normalized email or phone matches under the existing rules
- **THEN** the current merge rules apply and no duplicate is created.
