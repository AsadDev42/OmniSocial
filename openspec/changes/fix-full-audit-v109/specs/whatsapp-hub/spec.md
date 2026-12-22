## ADDED Requirements

### Requirement: WhatsApp controls do what they say
Every control on the WhatsApp page SHALL save or open something on this device, and SHALL NOT claim that a message was sent when no companion is connected.
#### Scenario: A follow-up is due
- **WHEN** the reminder time of a saved follow-up passes
- **THEN** the bell lists it and opens the Tools tab, where the chat opens with the message filled in.
#### Scenario: A keyword rule is saved
- **WHEN** an existing chat contains the keyword
- **THEN** that person is added to Contacts at the chosen stage once.
#### Scenario: The workspace has no number
- **WHEN** a signed-in workspace has no companion
- **THEN** the page says so, names the next step, and the menu count does not show this device's chats.
