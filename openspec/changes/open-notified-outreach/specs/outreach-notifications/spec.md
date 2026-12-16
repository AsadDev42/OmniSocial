## ADDED Requirements
### Requirement: Individual follow-up alert handoff
The in-app Notifications menu SHALL direct an individual follow-up alert to the exact named Outreach brand and focus the record without changing its status.

#### Scenario: Select the named brand
- **WHEN** an operator clicks or keyboard-activates an alert while another brand has a similar name
- **THEN** the selected row appears alone, its name receives focus, and the old status filter does not hide it

#### Scenario: Saved record has changed
- **WHEN** a stale alert refers to a deleted or replaced record
- **THEN** navigation stays put, tells the operator to reload, and restores focus to Notifications without changing brand records

#### Scenario: Aggregate entry
- **WHEN** the operator uses Overview's View due instead of one notification
- **THEN** the whole Due list is available

#### Scenario: Permission boundary
- **WHEN** the operator reads an alert or navigates from it
- **THEN** no provider contact, message send, or browser notification permission request occurs
