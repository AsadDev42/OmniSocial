## ADDED Requirements

### Requirement: A post can answer comments with a direct message
The app SHALL let the user set words, a message and a link on a post while writing it and after it is posted, and SHALL NOT claim that a message was sent when it was only prepared.
#### Scenario: A comment has the word and no server is connected
- **WHEN** a logged comment on that post contains one of the words as a whole word
- **THEN** the person is listed under Waiting for a DM with the message ready to copy, once for each post.
#### Scenario: The server does not know the rule
- **WHEN** the connected server is older and has no Comment to DM
- **THEN** the post is saved, the rule stays in the browser, and the app says so.
#### Scenario: The rule is on a posted post
- **WHEN** the user opens a posted post and switches Comment to DM on
- **THEN** the rule is saved with the post, and the app asks for the live link when the server needs it.
