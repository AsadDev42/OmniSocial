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

### Requirement: One deliberate reply action in the connected reader
The browser SHALL show the reply control only on a verified Facebook conversation after the server advertises the capability. It SHALL retain the text in memory on an uncertain result without starting another dispatch, and distinguish provider acceptance from delivery.

#### Scenario: Capable server returns an unknown result
- **WHEN** the operator clicks Send reply and the browser cannot confirm exact acceptance
- **THEN** the browser retains copyable text and does not offer an automatic retry

#### Scenario: Instagram or disabled server
- **WHEN** the connected reader shows an Instagram conversation or the server has not enabled replies
- **THEN** the browser does not show a reply form for the thread
