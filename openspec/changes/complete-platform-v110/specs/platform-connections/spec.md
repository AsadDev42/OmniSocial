## ADDED Requirements

### Requirement: Connecting an account ends in a clear result
The app SHALL say what a platform needs before the user starts, and SHALL show Connected only after the server confirmed it with the platform.
#### Scenario: The user approves
- **WHEN** the platform sends the user back with an approval
- **THEN** the Connect page names the connected account and the next step.
#### Scenario: The user refuses
- **WHEN** the platform sends the user back without an approval
- **THEN** the page says that nothing was connected and how to try again.
