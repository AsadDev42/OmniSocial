## ADDED Requirements

### Requirement: Sidebar controls are usable at both pointer sizes
Sidebar navigation rows and collapse/expand SHALL use the existing 40px desktop target when the primary pointer is fine and 44px when it is coarse.

#### Scenario: Tablet rail
- **WHEN** a user opens the expanded rail at intermediate width
- **THEN** the wordmark stays unobscured at its approved size, the toggle is unblocked, and the rail does not grow wider

#### Scenario: Short desktop viewport
- **WHEN** the viewport cannot show all entries at once
- **THEN** scroll, keyboard and touch can reach every existing route without moving the content grid or altering Calendar geometry
