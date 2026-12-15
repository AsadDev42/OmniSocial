## ADDED Requirements
### Requirement: Ordered carousel assets
OmniSocial SHALL retain a carousel's ordered, identifiable assets across Compose, Queue, Calendar, preview, workspace sync and supported export/import.

#### Scenario: Creator reopens the same carousel
- **WHEN** a creator adds two or more compatible assets, changes their order, and saves a carousel
- **THEN** reopening the same post after reload from Queue or Calendar shows the same media, order and targeted account preview

#### Scenario: Interrupted edit
- **WHEN** an asset write fails or a stale client attempts to overwrite a newer manifest
- **THEN** OmniSocial leaves the previous saved manifest intact and reports the failure or conflict

### Requirement: Explicit legacy and backup compatibility
OmniSocial SHALL preserve ordinary single-asset posts and prevent older API clients, backups or sync snapshots from silently removing carousel assets or adding incomplete carousels to Ready.

#### Scenario: Older or incomplete records
- **WHEN** a legacy scalar carousel or explicitly metadata-only carousel backup is opened
- **THEN** existing attachment information remains visible, missing assets are identified, and automated delivery is blocked

#### Scenario: Portable media backup
- **WHEN** a creator exports a complete supported local backup and imports it in a clean browser
- **THEN** the same carousel reopens with identical file bytes and item order

### Requirement: Destination-scoped carousel delivery
OmniSocial SHALL validate every ordered asset against each exact destination's format and delivery route, and SHALL never silently drop, reorder, reroute or publish only some assets.

#### Scenario: Mixed publishing capability
- **WHEN** one selected destination supports a carousel manually and another cannot accept one
- **THEN** the first retains its ordered manual handoff and the second is explicitly blocked with a destination-specific reason

#### Scenario: Adapter upload fails
- **WHEN** an adapter cannot upload or confirm all assets for one delivery
- **THEN** no partial submission is made and the queue records which destination failed without claiming publication

#### Scenario: Workspace authorization
- **WHEN** a user without access to the workspace or an asset requests its bytes or attempts promotion
- **THEN** the server denies the action without exposing asset data or changing post state

#### Scenario: Local Queue manual handoff
- **WHEN** an operator opens a saved local Carousel in Queue
- **THEN** they see its slides in order, can download each saved original or open its saved link, and an unavailable original is never substituted with a preview. Handoff does not change status or call a publishing provider.

#### Scenario: Reopen saved Team originals from Queue
- **WHEN** an authorized editor selects supported images for a saved Team Carousel and saves them
- **THEN** a second authorized session can open that Carousel in Queue and download the same files in the saved order. A stale save does not overwrite newer slides, and the action neither changes post status nor contacts a provider.
