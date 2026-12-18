## ADDED Requirements

### Requirement: Exact Personal thread handoff

Queue SHALL expose the ordered saved content of a local Personal thread for manual posting, with copy controls that do not change the post.

#### Scenario: Copy separate saved parts after reload

- **WHEN** a creator opens a local Personal Queue draft with saved thread parts
- **THEN** the handoff shows the exact platform and account, the saved opening caption and following parts in order, with separate copy controls for saved text and available attachment URLs and descriptions
- **AND** the app neither sends nor marks the thread posted

#### Scenario: The saved thread changes in another tab

- **WHEN** the queue or browser owner changes before a copy
- **THEN** the open handoff shall close or refuse the stale action without copying or modifying content
