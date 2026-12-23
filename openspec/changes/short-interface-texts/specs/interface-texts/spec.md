## ADDED Requirements

### Requirement: Short texts in the app
The app SHALL ask one short question in a question window, with at most one short line below it. A text on a page SHALL have at most 24 words.

#### Scenario: A question window
- **WHEN** the app asks before it does something
- **THEN** the question stands first in bold, and what it means stands below it in normal type

#### Scenario: Something is lost
- **WHEN** the action deletes data or cannot be undone
- **THEN** the short line says so

#### Scenario: A mistake costs work
- **WHEN** a question is marked as safe by default
- **THEN** Cancel has the focus, so Enter changes nothing

#### Scenario: A new long text
- **WHEN** a page text with more than 24 words or a question with more than 22 words is added
- **THEN** the test names the file, the line and the text
