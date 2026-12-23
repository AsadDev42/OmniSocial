## ADDED Requirements

### Requirement: Hand over the main owner of a team
My team SHALL let the main owner of a team make another owner the main owner. The app SHALL name the consequences and ask before it sends anything.

#### Scenario: Who sees it
- **WHEN** the main owner opens the menu of another owner
- **THEN** Make main owner is there, and nobody else sees it

#### Scenario: Confirmed
- **WHEN** the main owner confirms the question
- **THEN** the other person is the main owner, both are owners, and the list and Activity say so

#### Scenario: Cancelled
- **WHEN** the question is cancelled
- **THEN** nothing is sent

#### Scenario: The team changed in the meantime
- **WHEN** the role of the other person changed while the question was open
- **THEN** the main owner stays the same, the reason is shown and the list loads again
