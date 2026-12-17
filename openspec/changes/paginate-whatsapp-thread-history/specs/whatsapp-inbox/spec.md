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

### Requirement: The conversations list can retrieve older pages within the selected workspace

The browser SHALL show its older-page action only when the selected workspace returned a valid list cursor, and SHALL preserve the opened thread and unsent drafts when a page loads. The server SHALL bind list cursors to the installation and workspace separately from message-thread cursors.

#### Scenario: Older conversations are loaded while a thread is open

- **WHEN** a supported companion returns a list cursor and an operator loads the older page from the same workspace
- **THEN** the app merges distinct conversations, keeps the thread and drafts intact, and does not allow later refreshes to discard the retained older page
