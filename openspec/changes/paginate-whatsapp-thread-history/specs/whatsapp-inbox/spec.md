## ADDED Requirements

### Requirement: Authorized users can page backwards through WhatsApp thread history

The companion SHALL page exact conversation history with bounded page size. The browser SHALL request older history only using the returned cursor and only for the same authenticated workspace and selected thread, without deleting unsent drafts or duplicating messages.

#### Scenario: Older history is available

- **WHEN** a signed-in member opens a thread with a next cursor and chooses Load older messages
- **THEN** the browser retrieves the previous page, prepends any new message IDs, preserves the selected thread and draft, and shows another action only if another cursor is available

#### Scenario: Older response is stale

- **WHEN** an older page returns after the selected conversation, workspace, or authenticated session changes
- **THEN** the browser discards that response instead of mixing messages across scopes

#### Scenario: Older companions do not support paging

- **WHEN** the companion returns no next cursor
- **THEN** the current messages remain usable with no Load older action advertised
