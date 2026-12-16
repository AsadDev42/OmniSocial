## ADDED Requirements
### Requirement: Acknowledge preview saves after persistence
The local WhatsApp inbox SHALL NOT claim or display a persisted preview until it has saved the updated conversation to browser storage.

#### Scenario: A preview cannot be saved
- **WHEN** the user selects Save preview and the browser denies the write
- **THEN** the editor text, reply mode, stored draft, conversation history, and displayed takeover and preview-count states remain intact, and the user is told to retry or copy the text.

#### Scenario: A plain text or template preview persists
- **WHEN** the user retries after the browser allows the write
- **THEN** exactly one correctly labeled unsent preview is shown and is present after reload, without sending a request to a provider or creating a delivery receipt.
