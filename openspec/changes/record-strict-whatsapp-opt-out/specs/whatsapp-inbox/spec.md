## ADDED Requirements

### Requirement: Record explicit strict-bound WhatsApp opt-outs without replying

For accepted strict signed inbound text STOP, UNSUBSCRIBE, or OPT OUT, the companion SHALL store a revocation scoped to the exact server workspace, companion installation, business account, phone-number ID, and originating sender. It SHALL record the existing inbound event ID as evidence before acknowledging or writing into the inbox. It SHALL NOT send a reply or expose the sender or IDs in webhook responses.

#### Scenario: Duplicate STOP or intake retry

- **WHEN** an opt-out already exists for that sender and scope
- **THEN** a retry or another opt-out does not duplicate, replace or clear the original revocation
- **AND** an interrupted inbox write can retry without losing the revocation

#### Scenario: Non-command text or legacy mode

- **WHEN** the input is CANCEL, partial text, an interactive button title, or the deployment is not strict
- **THEN** the new ledger does not treat it as an opt-out
- **AND** existing non-strict Checkout behavior is unchanged

#### Scenario: Ledger or scope unavailable

- **WHEN** the target or authenticated installation scope cannot be established, or the ledger cannot save a command
- **THEN** the request is not acknowledged as processed and no inbox event is handled as a successful opt-out
