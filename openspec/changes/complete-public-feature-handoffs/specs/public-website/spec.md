## ADDED Requirements

### Requirement: Feature descriptions have an exact next step

The Features page SHALL link a described job to its canonical screen or setup guide and SHALL distinguish local work from shared or provider-backed work.

#### Scenario: Enter through the Features page to assign a teammate
- **WHEN** a visitor follows the Team feature and adds a local assignee
- **THEN** the assignee is available in Compose after reload, without an invitation or new workspace access

#### Scenario: Enter through the Features page to use WhatsApp
- **WHEN** a visitor follows the WhatsApp companion link
- **THEN** the planner opens the WhatsApp route, not the feed composer, and still states the connection requirement
