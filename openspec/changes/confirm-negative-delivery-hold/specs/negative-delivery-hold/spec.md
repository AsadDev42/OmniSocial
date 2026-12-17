## ADDED Requirements

### Requirement: A checked negative delivery result requires a separate retry

OmniSocial SHALL let an authorized operator record an exact checked negative result without starting an automatic send. It SHALL present this action only when the cooperating server confirms the reviewed attempt can be resolved.

#### Scenario: An authorized owner or admin reviewed the original attempt

- **GIVEN** the original attempt is settled and is the single current verification hold for the post
- **WHEN** the operator explicitly confirms that they checked the destination account and found no published post
- **THEN** the server records the negative result against that exact attempt
- **AND** the post is not sent, retried, or marked Posted by that action

#### Scenario: The active attempt changes while confirmation is open

- **GIVEN** the operator opened the original attempt and another session has since changed or replaced that hold
- **WHEN** the operator confirms the stale action
- **THEN** the server rejects the stale expected attempt ID without changing any other record
- **AND** the interface refreshes the delivery record without automatically resubmitting

#### Scenario: Cooldown expires after recording a negative result

- **GIVEN** the hold was resolved as not published
- **WHEN** the normal failure cooldown ends or the post is rescheduled
- **THEN** no worker sends it until a separately authorized explicit Retry
- **AND** ordinary failed posts without an operator decision retain their existing behavior
