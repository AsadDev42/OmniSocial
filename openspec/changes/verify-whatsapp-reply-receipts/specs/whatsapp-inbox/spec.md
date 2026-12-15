## ADDED Requirements
### Requirement: Distinguish authentic send outcomes
The WhatsApp inbox SHALL show the actual outcome returned by its companion and SHALL NOT invent a message receipt.
#### Scenario: A test reply is recorded
- **WHEN** the companion records a simulated send
- **THEN** the inbox marks it test-only after reload and excludes it from live usage.
#### Scenario: The companion returns an incomplete or mismatched receipt
- **WHEN** a reply response does not confirm the exact requested conversation and mode
- **THEN** the app reports the outcome as unconfirmed without showing the reply as queued or delivered.
