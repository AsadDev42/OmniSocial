## ADDED Requirements

### Requirement: Confirm disconnect in the same connection context

The browser SHALL issue Disconnect only for the connection and session it presented for confirmation.

#### Scenario: The tab signs out before confirmation

- **WHEN** the selected context changes before confirmation
- **THEN** no DELETE or disconnected success is shown

#### Scenario: The server confirms disconnect and refresh fails

- **WHEN** the server confirms the exact disconnected row and a follow-up read fails
- **THEN** the exact row no longer says Connected
- **AND** unrelated rows and refreshed context remain unchanged

#### Scenario: A delayed account list still shows the prior status

- **WHEN** a stale read returns after the current disconnect is confirmed
- **THEN** the read cannot reapply the previous Connected badge
