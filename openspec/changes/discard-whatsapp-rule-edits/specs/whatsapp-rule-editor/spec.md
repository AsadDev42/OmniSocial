## ADDED Requirements
### Requirement: Rule experiments can be discarded without persisting
The WhatsApp rule editor SHALL offer to discard unsaved edits without modifying the saved draft or issuing a network request. Restoring the last loaded or saved fields requires explicit confirmation.

#### Scenario: A tester rehearses a different rule text and pauses the draft
- **WHEN** they discard the unsaved edit
- **THEN** the previous text and pause state return, the preview clears and they can select another rule without saving

#### Scenario: A confirmation outlives its workspace editor
- **WHEN** a requested discard is confirmed after the workspace/editor has changed
- **THEN** it cannot modify the replacement workspace or a newer draft
