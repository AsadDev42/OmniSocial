## ADDED Requirements

### Requirement: Shared internal handoff notes for a verified conversation
The WhatsApp Inbox SHALL display notes separately from outbound messages in the existing thread. Only active owner, admin and editor members of the workspace bound to the exact conversation and companion installation SHALL see or add them. The browser SHALL not automatically share a legacy note.

#### Scenario: A teammate takes over
- **WHEN** an authorized user adds a note and another authorized teammate reopens the conversation
- **THEN** the same note and author label appear in the timeline after reload with no outbound reply or contact record

#### Scenario: Authorization or delivery of the save is uncertain
- **WHEN** the conversation cannot be confirmed, workspace access changed, the server is older, or the save fails
- **THEN** the app SHALL not expose another scope or claim a save, and SHALL preserve input in the active editor on a retryable error
- **AND** an identical retry SHALL not add another note

#### Scenario: An authorized user removes a note
- **WHEN** the author or a workspace owner/admin confirms removal
- **THEN** the note no longer appears after reload and a delayed retry SHALL not recreate it
