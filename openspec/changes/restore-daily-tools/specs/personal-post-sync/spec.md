## ADDED Requirements

### Requirement: Older details do not stop the sync of personal posts
The app SHALL send back the last day of a repeat and the old YouTube title that the server holds, so that personal posts can be saved.

#### Scenario: This browser never got the detail
- **WHEN** the server refuses the posts because a last day or an old title is missing
- **THEN** nothing on the server changes, and the app loads the server's posts before it sends again

#### Scenario: Old YouTube title
- **WHEN** a personal YouTube post has a title in the old place
- **THEN** the title is shown in the Title field and is not lost when the posts are saved
