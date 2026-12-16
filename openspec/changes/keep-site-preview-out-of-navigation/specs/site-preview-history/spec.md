## ADDED Requirements

### Requirement: Isolate builder previews from workspace navigation

The Sites & Funnels editor SHALL update its sandboxed preview without creating extra workspace history entries or removing later destinations.

#### Scenario: Operator returns from another screen
- **WHEN** a local operator opens Campaigns, visits Sites, edits a heading, changes viewport and opens Accounts
- **THEN** Back returns to Sites with the saved heading, Forward returns to Accounts, and two Back actions from Accounts reach Campaigns

#### Scenario: Preview remains isolated
- **WHEN** the operator switches between a custom page, a visual page and a mobile viewport
- **THEN** the preview reflects the current content and retains its original sandbox restrictions, and no lead or external request is sent by this workflow

#### Scenario: Operator inspects a visual call to action
- **WHEN** a builder opens a lead button in preview with and without a configured form destination
- **THEN** it explains what the downloaded page will do instead of loading a nested workspace; the configured export keeps its lead form anchor
