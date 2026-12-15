## ADDED Requirements

### Requirement: Comparison and draft destination share account identity

Competitor comparisons SHALL identify the owned account or platform total and SHALL NOT borrow a different account's metrics.

#### Scenario: Two saved accounts on one platform
- **WHEN** the operator picks a saved account in the Playbook
- **THEN** its queue, stored Analytics source/date, comparison and CSV agree
- **THEN** a generated draft opens with that exact account and no publishing date

#### Scenario: No exact record
- **WHEN** no Analytics row exists for the selected account or a workspace is active
- **THEN** no other account or local Personal metrics are presented as that account's evidence

#### Scenario: Hand-off cancelled or account no longer available
- **WHEN** the operator cancels a replacement, changes scope or loses the selected account
- **THEN** the existing draft is preserved
