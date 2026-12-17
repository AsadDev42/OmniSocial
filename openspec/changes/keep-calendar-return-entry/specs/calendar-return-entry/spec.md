## ADDED Requirements

### Requirement: Restore the local Calendar return context

The local planner SHALL restore the native Calendar period and its visible Personal, platform and status filters on the same history entry after a dated Queue or post handoff.

#### Scenario: Back from a reloaded Queue

- **WHEN** a user opens a filtered later Calendar date, reloads its Queue, and returns with Back
- **THEN** the original period and filters are restored and focus returns to the original date control if visible.

#### Scenario: Back from a dated post

- **WHEN** a user opens a specific Draft from Calendar Week and then returns from Compose
- **THEN** the original Week and visible exact post control return without changing the Draft or its status.

#### Scenario: A deliberately changed or unrelated view

- **WHEN** the user changes the period or filters, enters Day or List, or opens a fresh Calendar link
- **THEN** the previous return is not applied to that view, and no client or account details are written to the URL or local settings.
