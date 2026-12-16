## ADDED Requirements

### Requirement: Preserve exact Social accounts notes
A browser account note SHALL only be saved against the exact account, browser owner/session, and the list and note-map versions this tab loaded or wrote.

#### Scenario: Another tab removes an account or saves a newer note
- **WHEN** a user attempts to save a note from an outdated Social accounts page
- **THEN** no saved note is changed and the user's text remains available to copy before reloading
