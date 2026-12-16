## ADDED Requirements
### Requirement: Confirm local reply draft persistence
The WhatsApp local inbox SHALL show a successful draft save only when it has persisted the draft for the selected conversation. Saving a draft SHALL NOT add a message to the thread or request delivery.

#### Scenario: The browser denies a draft write
- **WHEN** the user saves an edited reply draft and local storage does not accept the write
- **THEN** the app keeps the existing persisted draft unchanged, retains the current editor text, and displays a failure with a retry or copy path without claiming success.

#### Scenario: Storage becomes writable again
- **WHEN** the user retries the retained text after storage becomes writable
- **THEN** the draft persists and reopens with the new text after reload only for the same conversation, without adding a timeline message.
