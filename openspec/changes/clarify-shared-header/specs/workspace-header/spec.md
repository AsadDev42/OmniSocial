## ADDED Requirements

### Requirement: Workspace header keeps search and utilities distinct

The workspace header SHALL keep Search workspace out of the utility controls' hit areas at supported widths. Its appearance SHALL distinguish search from adjacent secondary utilities without changing what those controls do.

#### Scenario: Tablet and compact desktop
- **WHEN** the app header is used with the full or compact sidebar at a tablet or compact desktop viewport
- **THEN** search and the utility hit areas do not overlap, and search remains centered in app content

#### Scenario: Phone controls
- **WHEN** a coarse-pointer phone opens the app
- **THEN** language, Copilot, Notifications and profile remain accessible, each hit area is at least 44 CSS pixels, and search keeps its keyboard access and accessible name

#### Scenario: Open profile menu receives a state update
- **WHEN** the profile menu is open and its content is refreshed while a menu item is focused
- **THEN** the matching menu item keeps focus and remains reachable in the scrollable popover
