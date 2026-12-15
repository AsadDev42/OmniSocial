## ADDED Requirements

### Requirement: Confirmed local campaign saves

The campaign planner SHALL report a draft, decision, results, or deletion as saved only after the browser accepts the corresponding write.

#### Scenario: Browser rejects a write
- **WHEN** browser storage rejects a campaign write
- **THEN** the current form and last saved list remain visible and the planner explains that the write failed

#### Scenario: Another browser tab changes campaign storage
- **WHEN** the stored list changed after the page loaded
- **THEN** the planner refuses to overwrite it and asks the operator to review the newer list before retrying

#### Scenario: Campaign storage is at capacity
- **WHEN** the operator tries to save a new draft with 200 saved campaigns
- **THEN** the planner keeps all saved campaigns and keeps the unsaved form filled in

#### Scenario: Local spend cap approval
- **WHEN** the operator confirms an approval and browser storage accepts it
- **THEN** the planner records it as local only and does not offer or initiate an external launch
