## ADDED Requirements

### Requirement: Independently authorize native Instagram comments
The system SHALL expose owned-media comment access only to authenticated, eligible workspace operators on an active professional account connected with native Instagram Login. It SHALL require the two documented native basic and comment scopes independently of the DM, publish and analytics capabilities.

#### Scenario: Comments consent without DM consent
- **WHEN** the selected native Instagram Login connection has basic and comment grants but no message grant
- **THEN** the account may read owned-media comments and the existing connected DM path remains unavailable

#### Scenario: Ineligible or changed access
- **WHEN** the actor is unauthorized, the token is disabled or expired, the connection is of a different login mode, or scope or connection changes during a call
- **THEN** no comment data is returned and no fallback credential is tried

### Requirement: Verify exact account and owned media before reading
The system SHALL verify the saved professional account against the exact native `/me` professional ID. It SHALL expose selectable media from that verified account's media edge using short-lived references, and SHALL recheck a selected media object's exact ID and owner before reading comments.

#### Scenario: Select an owned item
- **WHEN** the operator selects an item from the verified owned-media list and the live item ID and owner both match
- **THEN** the server requests only that item's top-level comments through the native reader

#### Scenario: An item cannot be proven owned
- **WHEN** the owner's ID is absent or does not match, or the reference belongs to another subject, account, workspace, actor or connection revision
- **THEN** the server does not request that item's comments or substitute an adjacent item

### Requirement: Limit returned data and pagination
The system SHALL cap requests, enforce separate reference types and return sanitized display fields with opaque scoped cursors. It SHALL NOT follow provider pagination URLs or make background requests, persist retrieved comments, or expose credentials.

#### Scenario: A supported comment page has more results
- **WHEN** an authorized operator requests another page using that item's supported cursor
- **THEN** the same ownership and permission checks apply and the next bounded page is added without duplicates

#### Scenario: No reliable page
- **WHEN** the provider returns an oversized, malformed, unauthorized or unavailable response
- **THEN** the reader shows the actual unavailable state without rendering rows from that response as a successful page

### Requirement: Keep the existing Inbox as the only entry point
The system SHALL add one read-only view inside the existing connected Inbox and distinguish it from DMs, manually saved comments, nested replies and external moderation. It SHALL retain the current theme and accessible controls.

#### Scenario: First visit and return to posts
- **WHEN** an eligible operator opens Instagram Comments, picks a post and returns to the list
- **THEN** the selected account remains in scope, focus is restored, and no additional primary navigation appears

#### Scenario: Data arrives after switching
- **WHEN** the operator selects a different account or media item before an earlier request completes
- **THEN** no earlier result changes the newly selected view
