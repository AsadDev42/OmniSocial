## ADDED Requirements

### Requirement: Review a posting suggestion before changing a schedule
Composer SHALL let the operator inspect general guidance without writing a draft, changing the queue, or bypassing setup.

#### Scenario: The operator has not chosen a workspace
- **WHEN** search opens the posting time action while Compose requires setup
- **THEN** the operator sees setup without a hidden schedule or new draft

#### Scenario: The operator opens and declines a suggestion
- **WHEN** the operator cancels, leaves Compose, or the underlying draft changes
- **THEN** the earlier suggestion does not replace the current schedule

#### Scenario: The operator accepts a converted time
- **WHEN** the operator confirms an applicable suggestion
- **THEN** the selected zone shows the same instant as the general Pakistan guidance
- **AND** the draft remains separate from Queue until a normal explicit save
