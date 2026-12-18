## ADDED Requirements
### Requirement: Discover connected sources without a provider request
Inbox SHALL show its existing connected DM sources and keep the Manual log separately identified. Comments SHALL remain a separate destination.
#### Scenario: Enter Inbox
- **WHEN** a user opens the Inbox without a manual record open
- **THEN** existing sources and the manual log are findable without contacting a provider until a reader requests data
### Requirement: Read and reply on narrow or wide screens
The WhatsApp reader SHALL keep two panes at desktop width and present one focused pane on narrow screens. A list-only detour SHALL preserve the current composer. An attempted switch with unsaved text SHALL require confirmation.
#### Scenario: Return to the same conversation on mobile
- **WHEN** a member opens a conversation, writes text, returns to the list and reopens the same conversation
- **THEN** focus returns to the thread and its unsaved text is still present
#### Scenario: Decline a switch with unsaved text
- **WHEN** a member with unsaved text attempts to switch to a different thread and cancels
- **THEN** the original thread and text remain and the new thread does not load
