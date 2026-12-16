## ADDED Requirements

### Requirement: Homepage product proof has usable next steps
The homepage SHALL show a genuine, labelled example of the selected task and a native link to its existing destination. Calendar opens the calendar; Compose opens focused workflow guidance; Outreach opens its manual log. No screenshot click or example context SHALL initiate publication, delivery, or account connection.

#### Scenario: Visitor chooses a task on mobile
- **WHEN** a visitor selects Compose or Outreach from the homepage product proof on a phone
- **THEN** the corresponding phone crop is selected at phone width and the visible native link takes the visitor to the named existing destination.

#### Scenario: Calendar remains usable without scripting
- **WHEN** JavaScript is unavailable on the marketing site
- **THEN** the default genuine Calendar example and its app route link remain visible.

### Requirement: Optional marketing evidence fails without blocking entry
The additional mobile images SHALL remain optional cache assets. A failed mobile image load SHALL keep the desktop image fallback and task destination.

#### Scenario: Mobile evidence is absent during a rollout
- **WHEN** the browser cannot load an optional Compose or Outreach mobile image
- **THEN** the desktop screenshot is attempted without removing the task link or preventing the app shell from installing.
