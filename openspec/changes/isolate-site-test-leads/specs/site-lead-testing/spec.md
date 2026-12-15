## ADDED Requirements

### Requirement: Local lead tests are separate from real submissions

Sites & Funnels SHALL keep test contact details out of Contacts, storage, and outbound requests.

#### Scenario: Operator records a test lead
- **WHEN** the active visual page or variant has a lead form and the operator enters valid sample details
- **THEN** the saved page and variant counters increase and are labelled as tests; the UI shows the resolved attribution

#### Scenario: Test counter write fails
- **WHEN** storage is unavailable or another tab changes Sites data before submission
- **THEN** the saved count stays unchanged, the inputs remain visible, and the UI explains how to retry

#### Scenario: Exported visual form has no destination
- **WHEN** the operator downloads a visual page without a valid form destination
- **THEN** the output has no submitting form for that block and explains that no submissions can be received
