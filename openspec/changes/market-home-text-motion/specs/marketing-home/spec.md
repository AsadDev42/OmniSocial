## ADDED Requirements

### Requirement: Optional homepage text motion

The marketing homepage SHALL use short, non-repeating motion to emphasize existing text without changing layout, text order, or controls.

#### Scenario: Visitor has standard motion enabled
- **WHEN** the homepage opens and the visitor scrolls to selected headings
- **THEN** the hero animates once and each selected section heading reveals at most once

#### Scenario: Visitor wants reduced motion or has JavaScript off
- **WHEN** reduced motion is preferred or scripting is disabled
- **THEN** the original headings, product screenshot, and navigation remain visible and usable without script-dependent hiding
