## ADDED Requirements
### Requirement: Tablet controls remain reachable
Queue SHALL keep the caption and every existing row command within the usable width without lateral scrolling.

#### Scenario: Mixed post states
- **WHEN** an operator opens a queue on a tablet containing draft, review and ready posts
- **THEN** the account and caption are readable and move, copy, edit, status and More remain reachable, including first-comment actions where applicable

#### Scenario: Open and dismiss
- **WHEN** the operator opens More, dismisses it and selects Edit on a draft
- **THEN** the menu fits onscreen and Compose opens the selected draft without marking any post as sent
