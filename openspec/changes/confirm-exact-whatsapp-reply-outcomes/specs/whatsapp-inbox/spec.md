## ADDED Requirements

### Requirement: Show the exact reply outcome

The shared inbox SHALL verify the receipt belongs to the submitted reply and current workspace session. It SHALL distinguish a test reply that was not sent, a confirmed failure, a queued or accepted reply that has not been confirmed delivered, and a delivered or read reply.

#### Scenario: Failed, test or uncertain receipt

- **WHEN** the receipt reports a failure or test result, or cannot be verified
- **THEN** the reply text stays available and the operator sees the matching outcome without a delivery claim

#### Scenario: Receipt is accepted while the operator edits

- **WHEN** a valid reply succeeds and the operator has typed new text
- **THEN** refreshing the transcript preserves the new draft, notes, and loaded history
- **AND** a late receipt does not alter any other workspace, session, or conversation
- **AND** the reply does not resume paused automation
