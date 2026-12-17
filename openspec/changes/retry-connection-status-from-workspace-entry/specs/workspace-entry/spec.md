## ADDED Requirements

### Requirement: Recover an interrupted workspace access check from the intended route

The entry gate SHALL distinguish a failed or pending connection check from a successful check that found no verified channel. A retry SHALL read the current workspace's connection status without initiating a connection or changing the intended route.

#### Scenario: A saved signed-in session reloads Queue during an interrupted lookup
- **WHEN** the status request fails
- **THEN** the gate describes the failure and offers Retry connection check, leaving Queue inaccessible until the current workspace is verified
- **AND** retrying only reads status; an eligible verified connection opens Queue in place, while a successful empty result still offers regular setup
- **AND** the previous browser history and drafts remain unchanged
