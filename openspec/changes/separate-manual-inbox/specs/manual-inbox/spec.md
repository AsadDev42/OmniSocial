## ADDED Requirements

### Requirement: Find received messages apart from outreach
The app SHALL route desktop navigation, mobile More, search and direct links to the same Manual inbox without duplicating its actions or message records in Outreach.

#### Scenario: First visit by deep link
- **WHEN** an unconfigured visitor opens #inbox and chooses local planning
- **THEN** setup identifies Inbox, the Inbox heading receives focus and only the manual message form appears.

#### Scenario: Conversations have independent counts
- **WHEN** both new manual messages and eligible follow-ups exist
- **THEN** Inbox displays the new count and Outreach displays the due count independently. Reading a message updates Inbox only; locked items reveal no count.

#### Scenario: Returning to a saved message
- **WHEN** a user opens the WhatsApp handoff and returns via browser history or reloads #inbox
- **THEN** the correct section and saved message are present, with no automatic reply, new provider session or change to permissions.
