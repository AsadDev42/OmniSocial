## ADDED Requirements

### Requirement: Append a reusable caption without replacing the main caption

When a template differs from the existing main caption, the app SHALL let a creator append it with a blank line, explicitly replace the caption, or cancel. Account, platform captions, and first comment SHALL remain unchanged. A stale confirmation SHALL not modify the draft.

#### Scenario: Append and reopen

- **WHEN** a creator appends a multiline template from Library to a saved Personal draft
- **THEN** Compose retains the original caption, adds the unchanged template on a new paragraph, and reload restores the exact combined text and other fields

#### Scenario: Another tab saves while the dialog is open

- **WHEN** another tab saves a new version of the Personal caption before confirmation
- **THEN** the old confirmation makes no write and directs the creator to review the draft
