## ADDED Requirements

### Requirement: Review and save a Team draft from chat
The assistant SHALL preview exact caption, Team and chosen platform before saving an unscheduled draft on explicit confirmation.

#### Scenario: Save without publishing
- **WHEN** an editor confirms the draft preview
- **THEN** the existing Queue stores one exact, unscheduled Draft in that Team
- **AND** no schedule, account, approval, publishing or outbound action occurs

#### Scenario: The preview is cancelled or access changes
- **WHEN** a user cancels or loses the workspace role before confirmation
- **THEN** nothing is submitted in that scope

#### Scenario: A reply isn't an action
- **WHEN** model text says to publish or send
- **THEN** it is displayed only and no product action executes
