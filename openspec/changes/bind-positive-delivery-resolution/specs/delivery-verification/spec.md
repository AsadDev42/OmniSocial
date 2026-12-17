## ADDED Requirements

### Requirement: Positive resolution applies only to the revision handed to the provider
The scheduler SHALL commit an immutable fingerprint of the exact saved revision in the same transaction as the last reversible handoff marker and before contacting the provider. Only an existing owner or admin authorized for the post's scope SHALL positively resolve exactly one settled attempt when its receipt matches the current Ready revision. The receipt SHALL NOT appear in queue output or account export.

#### Scenario: An unchanged revision can be confirmed by an operator
- **WHEN** an authorized operator confirms that the single held attempt was published and its stored revision matches the current Ready post
- **THEN** the service records the exact attempt and marks that revision Posted
- **AND** it does not make a new provider request

#### Scenario: The saved revision was changed
- **WHEN** the current Ready post differs from the submitted revision
- **THEN** the service returns a conflict, changes neither the current post nor the held attempt, and does not allow an automatic resend

#### Scenario: Older or ambiguous attempts cannot prove the submitted revision
- **WHEN** the hold predates receipt tracking or has sibling active holds
- **THEN** the service refuses positive resolution without fabricating a revision or releasing the hold
- **AND** the existing separately-authorized negative resolution rules remain unchanged
