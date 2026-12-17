## ADDED Requirements

### Requirement: New posts use the explicit active Team queue destination
An invited Editor, Admin, or Owner using New post from their explicitly filtered, active Team Queue SHALL open Compose in that workspace. The normal server connection and role gates SHALL apply, and the handoff SHALL NOT infer a social account, assignee, or date.

#### Scenario: An Editor starts their first Team review
- **WHEN** the Editor joins and reloads an active workspace, filters the ordinary Queue to that Team, and uses New post
- **THEN** the draft opens in that exact workspace rather than Personal
- **AND** after submission an authorized Admin can review it without a Personal copy appearing in the Team

#### Scenario: A draft belongs to another scope
- **WHEN** the operator has another unsaved draft before opening the exact Team draft
- **THEN** the app SHALL ask before leaving the other draft in its own scope
- **AND** cancellation or a stale choice SHALL leave the visible Queue and draft intact

#### Scenario: The filtered workspace is not editable or active
- **WHEN** the operator cannot edit the selected Team or its connections are not the active scope
- **THEN** New post SHALL not fall back to Personal or reuse another workspace account
