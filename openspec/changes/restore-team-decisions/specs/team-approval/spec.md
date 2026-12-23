## ADDED Requirements

### Requirement: Review a team post in Queue
The Queue SHALL let an owner or admin approve a team post in review or return it with a note, and SHALL let an owner, admin or editor other than the author record an opinion on the version shown.

#### Scenario: Ask for changes
- **WHEN** an admin writes a note and presses Ask for changes
- **THEN** the post returns to Draft and the note is visible on the post in Queue

#### Scenario: The post changed
- **WHEN** the server says the post is no longer the version on screen
- **THEN** no decision is saved and the dialog shows the new version

#### Scenario: Details are missing
- **WHEN** an owner approves a post without an account, a date or a time
- **THEN** the post stays in review and the app says what to add

### Requirement: Two-approval rule
My team SHALL let an owner require two approvals from people other than the author, and SHALL show the rule to every member.

#### Scenario: Not enough approvals
- **WHEN** the rule is on and fewer than two people approved the current version
- **THEN** the post cannot be marked Ready and the dialog shows how many approvals are missing

#### Scenario: Return to review
- **WHEN** an owner or admin returns a Ready post to review under the rule
- **THEN** it leaves the publishing line and needs two new approvals

#### Scenario: A returned post is edited
- **WHEN** somebody edits a post that was returned to review
- **THEN** the server accepts the edit and the post needs approvals for the new version
