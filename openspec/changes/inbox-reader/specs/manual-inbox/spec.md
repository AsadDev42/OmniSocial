## ADDED Requirements
### Requirement: Read saved messages before taking action
Inbox SHALL open on the list with one explicit route to manual intake. Selecting a message SHALL NOT mark it read or send a reply.

#### Scenario: Same sender on separate accounts
- **WHEN** an operator filters by account and opens one of two similar messages
- **THEN** only the selected record exposes actions, its exact recipient is visible, and returning preserves the filters

#### Scenario: A long list on a small screen
- **WHEN** the operator opens a result beyond the first 200 matches
- **THEN** the full message is readable in a single phone view and Back returns to the same page and message; each page renders at most 200 results

### Requirement: Protect local records and drafts
The inbox SHALL keep capture and reply state separate, preserve exact multiline content, and distinguish recorded replies from provider delivery.

#### Scenario: Incomplete capture
- **WHEN** saving fails or the operator switches to a different message
- **THEN** intake text is retained in this tab and no unrelated record is changed

#### Scenario: Record and restore
- **WHEN** a draft is copied, confirmed as sent manually, deleted and restored with Undo
- **THEN** the saved reply and status survive reload and no provider request is made

### Requirement: Keep the reader while logging another manual message
The Inbox SHALL return to the original exact reader when the operator exits a capture opened from a message. An explicitly saved capture from the reader SHALL open the exact new local record and retain the prior reader in browser history. A capture opened from the list SHALL still return to the list after saving.

#### Scenario: Back from a capture opened while reading
- **WHEN** the operator opens Log message from a reader and selects Back or presses Escape
- **THEN** the same previous reader returns with focus and its message unchanged, the capture remains unsaved, and no message text or accounts are stored in browser history

### Requirement: Show eligible receiving accounts when the workspace check finishes
An already open manual capture form SHALL refresh receiving-account options after the current workspace's connection lookup completes. It SHALL preserve the current platform, selected account, blank selection, focus and unsaved message. The lookup SHALL NOT imply that a message was fetched or sent.

#### Scenario: Current connection list arrives while a message is being entered
- **WHEN** a user opens capture before the verified workspace account list finishes loading
- **THEN** eligible options appear without changing any text, current account selection, focus, or history
