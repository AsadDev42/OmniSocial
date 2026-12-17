## ADDED Requirements

### Requirement: An accepted reply reconciles only its original unchanged draft
A definitive existing reply receipt MAY clear the exact unchanged browser session draft that produced it after the operator leaves that conversation. It SHALL NOT change a different workspace or thread or any intervening saved draft.

#### Scenario: An accepted reply arrives while the operator is in another conversation
- **WHEN** the delayed receipt is accepted and the previously saved draft still matches that submitted revision
- **THEN** reopening the original thread does not present that body as unsent
- **AND** no late receipt, draft or toast leaks into the other thread

#### Scenario: Rejection, dry run or later draft
- **WHEN** a receipt is inconclusive, rejected, a test receipt, or the draft was independently saved again
- **THEN** the remaining draft is not discarded by late reconciliation
