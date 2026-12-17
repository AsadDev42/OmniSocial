## ADDED Requirements

### Requirement: Sync the displayed workspace's exact connected account
The workspace Analytics panel SHALL use the same explicit workspace for the report and the selected channel sync and SHALL discard stale prior-workspace responses. The Personal input SHALL remain limited to the verified owner.

#### Scenario: Operator selects a second workspace
- **WHEN** an editor or above chooses a channel listed for a non-default active workspace
- **THEN** the browser submits its exact workspace and channel, and updates only that workspace's confirmed snapshots

#### Scenario: Hosted app or workspace switch
- **WHEN** the browser performs an allowed cross-origin workspace read or sync or the user changes workspace mid-read
- **THEN** only documented method/path combinations pass preflight and late first-workspace responses do not repaint the second workspace
