## ADDED Requirements

### Requirement: Explicit and scoped Page replies
The system SHALL keep Facebook Page reply dispatch off by default, and when enabled SHALL accept only an authorized operator's explicit text for an exact Page and existing conversation with a verified inbound message less than 24 hours old.

#### Scenario: Exact connection and recipient
- **WHEN** an authorized operator submits a signed thread reference and valid text
- **THEN** the server verifies the selected Page and one Page-scoped recipient from the actual conversation before considering a send

#### Scenario: Reply window or access is unavailable
- **WHEN** the provider cannot prove a recent inbound message or the operator or connection is no longer eligible
- **THEN** no dispatch occurs

### Requirement: Durable conservative attempt handling
The system SHALL atomically journal a keyed digest of the attempt without storing message text or a recipient identifier, and SHALL never automatically retry an unconfirmed dispatch.

#### Scenario: Provider returns an ambiguous response
- **WHEN** an explicit dispatch has no exact acceptance receipt
- **THEN** the attempt remains unconfirmed and an identical request cannot dispatch again automatically

#### Scenario: Exact acceptance receipt
- **WHEN** the provider accepts the reply for the verified recipient
- **THEN** the response may report acceptance but does not report delivery
