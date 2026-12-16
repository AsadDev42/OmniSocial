## ADDED Requirements

### Requirement: Keep the requested destination through workspace setup
The app SHALL keep a validated destination through setup in the same history entry without treating account creation or a local choice as verification.
#### Scenario: Local planning
- **WHEN** a new signed-out visitor chooses the local planner
- **THEN** show the requested section without sign-in or a network connection, or explain if the preference could not be saved
#### Scenario: Workspace registration
- **WHEN** a visitor selects workspace access, reloads Settings, then signs up
- **THEN** retain the requested section on Connections and display a clear next step for the current role
#### Scenario: Verified channel
- **WHEN** the current workspace returns a confirmed channel
- **THEN** offer the original destination in place of the generic Overview action, without auto-connecting, syncing or publishing
#### Scenario: No confirmation
- **WHEN** a channel is pending or connection verification is unavailable
- **THEN** withhold the verified continuation and show the next action or retry
#### Scenario: Separate routing rules
- **WHEN** an invite is pending or WhatsApp was requested
- **THEN** preserve invitation review first and otherwise use WhatsApp's authenticated access without requiring a publishing connection
#### Scenario: No setup intent
- **WHEN** Settings or Connections is opened independently
- **THEN** do not reuse another entry's destination
