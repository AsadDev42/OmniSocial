## ADDED Requirements

### Requirement: DM simulations are isolated

Multi-turn and single-message tests SHALL NOT write Contacts or send messages.

#### Scenario: Test address equals an existing contact
- **WHEN** an operator simulates sharing contact information, STOP or a handoff using an existing contact handle
- **THEN** the transcript explains the simulated result and the real contact and workspace data stay unchanged

#### Scenario: Lead capture is off or not requested
- **WHEN** a test message includes contact information before a matching prompt or with capture disabled
- **THEN** the test does not mark it as a captured lead

#### Scenario: A model result arrives after a newer test
- **WHEN** a newer message, different handle or reset replaces the current test
- **THEN** the old model result cannot overwrite the current test outcome
