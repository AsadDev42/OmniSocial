## ADDED Requirements

### Requirement: Synchronize explicit Personal YouTube titles without planting delivery or data loss

The server SHALL store an optional exact Personal YouTube title independently from caption content. A compatible client SHALL negotiate title-aware post snapshots using the server's advertised schema. An older posts snapshot SHALL NOT clear or replace any current titled records. An incompatible backend SHALL NOT receive the local title or replace its Personal post section; unrelated sections remain available.

#### Scenario: Exact Personal title and caption survive sync
- **WHEN** an authorized browser saves and uploads an explicit video title using the negotiated posts schema, then downloads it on another session
- **THEN** it reads the same title, caption, account, and exact saved server record, and title and caption can be copied separately

#### Scenario: Old or invalid writes leave saved data intact
- **WHEN** an old client submits a posts snapshot without the schema marker, or an incompatible title is submitted for Instagram, a non-video, a Team record, or an invalid value
- **THEN** the server refuses the affected write before overwriting any titled record; unrelated sync sections are still allowed

#### Scenario: Manual provider boundary
- **WHEN** a titled video is Ready or a title is added during a pending automated preparation
- **THEN** no automatic publishing request occurs for that title, and the operator can see that publication must be done manually
