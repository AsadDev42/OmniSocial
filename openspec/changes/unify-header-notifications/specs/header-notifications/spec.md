## ADDED Requirements

### Requirement: Single notification launcher
The app SHALL expose one header Notifications launcher across responsive sizes. Its popover SHALL retain exact workspace alert routes and local read controls, and provide a separately labeled entry to server notifications.

#### Scenario: Open a workspace follow-up
- **WHEN** a user opens Notifications and chooses a brand follow-up
- **THEN** Outreach shows the exact selected record
- **AND** only workspace notification read state changes.

#### Scenario: Independent server inbox and badge
- **WHEN** workspace alerts and server updates both exist
- **THEN** the header shall show the workspace count and identify the two distinct counts accessibly
- **AND** the server entry shall show its own count without adding it to workspace unread
- **AND** the server count shall remain visible on the header when the workspace count reaches zero.

#### Scenario: Server drawer and focus
- **WHEN** a user chooses the server notifications entry
- **THEN** the existing Inbox, Announcements, and Digest preferences tabs remain available with their original authorization rules
- **AND** closing the drawer restores focus to the single header launcher.
