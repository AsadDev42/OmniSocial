## ADDED Requirements

### Requirement: Unavailable client review retires both feedback surfaces
When an open review becomes unavailable or its deliverable changes, OmniSocial SHALL remove standard and inline feedback actions and previous review content, preserve only text typed by that visitor in clearly labeled read-only recovery fields, and clear the fields when the dialog closes. Delayed responses from the retired review SHALL NOT restore its content. A generic failure of the optional inline API SHALL NOT invalidate an otherwise available standard review.

#### Scenario: Current client review becomes unavailable
- **WHEN** standard or inline feedback confirms that the open review link is no longer valid
- **THEN** prior captions, quotations, notes and all send actions disappear
- **AND** any unsent feedback text remains available only to copy before closing

#### Scenario: Optional inline API does not exist
- **WHEN** the standard review opens successfully but the optional inline endpoint returns a generic response without confirming its support
- **THEN** the visitor can still send standard feedback and is not offered inline notes
