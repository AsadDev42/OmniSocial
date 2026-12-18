## ADDED Requirements

### Requirement: Open the exact verified workspace profile
Accounts SHALL provide a native profile link when the exact workspace connection is verified and its supported platform/handle identifies a canonical URL unambiguously.

#### Scenario: The workspace has two verified accounts with the same handle
- **WHEN** Accounts renders the two rows
- **THEN** each link leads only to the matching platform and handle
- **AND** opening Accounts itself fetches no provider page

#### Scenario: Connection is not verified or URL cannot be inferred
- **WHEN** a workspace-only row is expired, disabled, manual, ambiguous or unsupported
- **THEN** there is no guessed native profile link and its existing Connection details remain
