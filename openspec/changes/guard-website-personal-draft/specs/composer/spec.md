## ADDED Requirements

### Requirement: Safe website trial handoff
Compose SHALL preserve existing work until explicit confirmation of a safe replacement, even when an incoming caption matches the old one.

#### Scenario: Different platform, same caption
- **WHEN** a visitor transfers an already-used caption with a new destination
- **THEN** Cancel is focused first and keeps the old draft; explicit replacement starts a Personal draft without side recipients, schedule or prior account

#### Scenario: Storage unavailable or scope changed
- **WHEN** the saved draft changes, is in conflict, has a device file, or cannot be replaced safely
- **THEN** the old form and data remain intact and the incoming text can be copied

#### Scenario: First transfer
- **WHEN** there is no existing work
- **THEN** the editor receives the website platform, caption, first comment and media link without queueing or publishing

### Requirement: A first-run route detour preserves the pending website draft
A pending same-tab website draft SHALL not be consumed while an unrelated app route is open. Returning to Compose SHALL allow the visitor to complete the original choice before saving without silently replacing any existing draft.

#### Scenario: Inspect Accounts before choosing local planning
- **WHEN** the visitor carries a website draft to Compose, navigates to Accounts, and returns with or without an Accounts-page reload
- **THEN** the exact handoff remains available, and local storage is written only after the visitor makes the explicit local choice
