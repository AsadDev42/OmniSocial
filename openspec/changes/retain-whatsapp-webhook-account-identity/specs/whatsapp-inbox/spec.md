## ADDED Requirements

### Requirement: Retain webhook account identity metadata

The companion parser SHALL retain a syntactically valid business account ID and destination phone-number ID as optional string metadata from their own WhatsApp webhook entry and change. It SHALL NOT infer metadata from the sender, display phone, recipient, another webhook change, or unrecognized envelope type. This metadata alone SHALL NOT authorize routing or delivery.

#### Scenario: Multiple entries or changes

- **WHEN** a WhatsApp envelope includes inbound messages or status events for different changes or entries
- **THEN** each event retains only its containing account and destination number metadata
- **AND** missing or malformed fields remain absent without discarding the existing event
