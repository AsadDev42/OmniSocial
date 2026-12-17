## ADDED Requirements
### Requirement: Setup only presents readiness for the saved service address
The setup screen SHALL hide earlier readiness and dashboard action when the unsaved field differs from the saved, normalized service address. It SHALL offer the existing Save and check action and prevent a stale response from asserting readiness for a replacement address.

#### Scenario: A ready service is followed by an address edit
- **WHEN** an operator changes the setup field without saving
- **THEN** the previous result and link are no longer presented, and Check again cannot start a request

#### Scenario: The earlier service responds after an address change
- **WHEN** a delayed check returns after a different service URL is saved and checked
- **THEN** its result cannot replace the new service's status or dashboard link

#### Scenario: The user takes a same-tab setup detour
- **WHEN** the user opens another app screen and returns before saving the changed address
- **THEN** setup preserves the unsaved field and still offers Save and check without making a readiness request
