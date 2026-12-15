## ADDED Requirements

### Requirement: Calendar owns an account-scoped feed preview

The tool SHALL provide a single read-only feed planning view in Calendar and use links from adjacent screens. The preview SHALL keep workspace, network, and account distinct and SHALL NOT claim to show a provider's live feed.

#### Scenario: Plan distinct feeds
- **WHEN** multiple accounts have posts in the workspace
- **THEN** the preview shows no mixed feed and displays only the selected platform and account
- **AND** Instagram Stories do not appear in the Instagram feed

#### Scenario: Open from Compose or Queue
- **WHEN** the operator follows a feed preview link
- **THEN** Calendar opens the same grid with the originating workspace, and uses the exact Composer recipient when available
- **AND** unsaved input and saved schedules are not changed by previewing

#### Scenario: Review a preview with the keyboard
- **WHEN** the operator changes accounts or inspects a post by keyboard
- **THEN** the control retains focus across repaint or returns it to the tile when the inspector closes
- **AND** opening an item uses the existing post view or edit flow
