## ADDED Requirements

### Requirement: Keep the visible workspace inbox current

The inbox SHALL refresh the existing authorized workspace and open-thread views while the page is visible and a shared inbox was loaded successfully. Refresh SHALL use read-only requests, limit overlapping work, and back off on temporary errors.

#### Scenario: A new message arrives in an open thread

- **WHEN** another message becomes available to the currently open shared inbox thread
- **THEN** a refresh shows it without resetting reply and note drafts, search, focus or scroll
- **AND** no message, draft, or note is sent by the refresh

#### Scenario: User changes scope or access fails

- **WHEN** a request completes after changing thread, workspace or session, entering local mode, or hiding the inbox
- **THEN** the former response SHALL NOT change the visible inbox
- **AND** the refresh SHALL pause outside a visible, authorized shared inbox
- **AND** a temporary failure SHALL wait before another refresh, while a denied binding or access SHALL require reopening or manual retry
