## ADDED Requirements

### Requirement: Section results have a usable keyboard landing
Workspace Search SHALL put keyboard focus on the visible destination section heading or its existing targeted focus when a section result is activated with the keyboard. This SHALL NOT change pointer activation, dismissal, or exact entity actions.

#### Scenario: Search lands on Social accounts
- **WHEN** a user opens Workspace Search, searches for Social accounts and activates it with the keyboard
- **THEN** the Social accounts heading receives focus and the next Tab reaches Add account

#### Scenario: A section is gated by first-run setup
- **WHEN** a user activates a locked section result with the keyboard
- **THEN** the visible setup heading receives focus and the user can reach the existing local planner, sign-in or help controls

#### Scenario: Search dismissal or focused exact actions
- **WHEN** a user dismisses Search or opens an exact account, post, or brand
- **THEN** the existing focus return or direct entity destination remains in effect
