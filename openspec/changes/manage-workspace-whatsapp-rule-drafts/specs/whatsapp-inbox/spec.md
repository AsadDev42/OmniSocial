## ADDED Requirements

### Requirement: Manage inert workspace automation drafts

The WhatsApp inbox SHALL let an owner or admin save and preview welcome, keyword, away, and follow-up drafts for the exact configured workspace and companion installation. Saved drafts SHALL NOT enable or pause hosted automation, send a message, or write to the companion.

#### Scenario: Workspace or installation differs

- **WHEN** another workspace or installation is selected, or the account is no longer a workspace manager
- **THEN** previously displayed drafts cannot be read, updated, or copied to the new scope by an old response
- **AND** the server SHALL resolve scope from configuration and authenticated membership, not browser-supplied identifiers

#### Scenario: Draft conflict

- **WHEN** a manager saves using a stale revision or binding stamp
- **THEN** the server rejects the change without replacing the saved draft
- **AND** the editor retains the in-progress text so the manager can copy it before refreshing

#### Scenario: Workspace deletion

- **WHEN** the workspace is deleted
- **THEN** all its stored rule drafts are removed
