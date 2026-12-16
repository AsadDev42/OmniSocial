## ADDED Requirements

### Requirement: Preserve Calendar day context through Queue

The existing Queue New post control SHALL carry the active Calendar day into Compose without rearranging Calendar or modifying queued posts.

#### Scenario: Create the next post for a populated date

- **WHEN** a user opens a populated Calendar date in Queue and activates New post with no active draft
- **THEN** Compose opens with that exact date and the explicit selected workspace if that workspace permits editing
- **AND** the form stays in Draft, preserving the existing queue until the user explicitly saves

#### Scenario: Keep an independent draft intact

- **WHEN** the day differs from the current draft, or the selected workspace differs
- **THEN** Compose opens with the new date only after a clear confirmation
- **AND** the active draft's workspace, copy and existing time are not overwritten by the Queue context
- **AND** Cancel, a stale day scope, and a viewer-only workspace leave the current state unchanged

#### Scenario: Normal Queue does not become Calendar

- **WHEN** the day filter is absent or cleared
- **THEN** Queue New post does not populate a date from a previous Calendar entry
