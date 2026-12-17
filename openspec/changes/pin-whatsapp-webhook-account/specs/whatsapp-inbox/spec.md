## ADDED Requirements

### Requirement: Validate the exact account of a signed WhatsApp webhook in strict staging

When WHATSAPP_STRICT_WEBHOOK_BINDING is true, the companion SHALL match the entire raw signed webhook to the boot-time business account and phone-number IDs before storing any inbound message or applying any status. Missing connection identity, malformed envelopes, and mixed or mismatched batches SHALL fail closed without echoing target identifiers.

#### Scenario: Exact account and valid signature

- **WHEN** the signature and entire envelope match the pinned account
- **THEN** the companion may store the inbound messages or update their statuses
- **AND** it does not dispatch Checkout, AI, or rule hooks in strict staging

#### Scenario: Runtime settings attempt to retarget

- **WHEN** saved dashboard credentials differ or an operator attempts to change the WhatsApp number at runtime
- **THEN** strict staging uses only its boot-time environment binding and does not perform a dashboard provider check or credential mutation
- **AND** invalid or changed boot binding does not process webhooks

#### Scenario: Strict mode is disabled

- **WHEN** strict staging was not explicitly enabled
- **THEN** existing verification, inbox processing, and runtime settings continue unchanged
