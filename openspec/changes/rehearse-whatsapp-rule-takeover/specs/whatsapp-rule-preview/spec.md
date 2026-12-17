## ADDED Requirements
### Requirement: Local WhatsApp rule rehearsal respects test takeover
A local WhatsApp automation rule preview SHALL identify the selected fictional conversation and suppress a would-be reply while its test takeover is enabled, without sending a message or changing the saved rule. It SHALL discard a stale result when the conversation or its takeover state changes.

#### Scenario: Test takeover starts after a normal rehearsal
- **WHEN** the operator previews a matching rule and then enables test takeover on the selected local conversation
- **THEN** the former result clears and another preview explains that the rule would not run

#### Scenario: The operator selects a different fictional conversation
- **WHEN** the operator switches to another test conversation or ends test takeover
- **THEN** its current takeover and the existing rule pause are evaluated independently without modifying workspace drafts or sending anything
