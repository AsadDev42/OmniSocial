## ADDED Requirements

### Requirement: First-use Overview has one draft action

Overview SHALL present one primary action that starts a post or resumes the exact unfinished draft, and keep instructional steps separate from interactive controls.

#### Scenario: The local queue has no posts
- **WHEN** a person opens Overview with no saved posts and no in-progress caption
- **THEN** New post is the only draft action, first-use guidance remains readable, and the example and Queue remain separately reachable

#### Scenario: A draft survives a return to Overview
- **WHEN** a person navigates away while an unfinished caption or first comment is saved
- **THEN** the same primary action says Continue draft and reopens the saved content without creating a second post
