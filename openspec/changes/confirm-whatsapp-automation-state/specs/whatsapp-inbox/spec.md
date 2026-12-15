## ADDED Requirements
### Requirement: Verify automation state before confirmation
The hosted inbox SHALL report a takeover transition only after its companion confirms the exact thread and desired automation state.
#### Scenario: Companion response is unavailable or mismatched
- **WHEN** the response does not confirm the requested state for the selected thread
- **THEN** the inbox reports the change as unconfirmed and does not store it as successful.
