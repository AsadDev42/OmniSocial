## ADDED Requirements

### Requirement: A repeating post can have a last day
Write a post SHALL let a person choose a last day for a repeat, and the app SHALL make no copy after that day.

#### Scenario: The last copy
- **WHEN** a repeating post is marked as posted and its next day is after the last day
- **THEN** no copy is made and the app says that this was the last repeat

#### Scenario: On the last day
- **WHEN** the next day is the last day itself
- **THEN** the copy is made

#### Scenario: Half a date
- **WHEN** the last day is only partly filled in
- **THEN** the post is not saved and the app asks to finish the date or leave it empty

### Requirement: Stop the repeat of one post
The menu of a repeating post SHALL offer to stop its repeat, and SHALL offer Undo.

#### Scenario: Team post
- **WHEN** a person who may change a team post stops its repeat
- **THEN** the repeat ends on the server, and the browser shows it as ended only after the server agreed

#### Scenario: No permission
- **WHEN** the server refuses
- **THEN** the repeat stays and the reason is shown

### Requirement: A repeating team post marked by hand
A repeating team post that is marked as posted by hand SHALL get its next draft for the team, unless the repeat has ended.

#### Scenario: Undo
- **WHEN** the person presses Undo
- **THEN** that new draft is removed again
