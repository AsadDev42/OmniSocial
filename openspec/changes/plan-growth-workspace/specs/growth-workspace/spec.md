## ADDED Requirements

### Requirement: Evidence-backed competitor suggestions
The workspace SHALL suggest relevant competitors for verified connections and make every comparison reviewable and attributable.

#### Scenario: A verified social connection is added
- **WHEN** there are suitable matches from authorized public sources
- **THEN** the owner sees candidates with match reasons and can accept, remove, or add a profile before comparing channels and equivalent time ranges

#### Scenario: Data is insufficient
- **WHEN** a profile lacks comparable or current public data
- **THEN** the workspace explains the limit, shows available sources and dates, and does not invent a result or treat missing metrics as zero

### Requirement: Shared team conversations
The workspace SHALL allow permitted team members to work on inbound messages from connected providers.

#### Scenario: Staff handles a WhatsApp conversation
- **WHEN** an inbound event creates a thread for an authorized workspace
- **THEN** a permitted manager can assign it and the authorized responder can reply from the same thread, inspect the send result, and stop automation until an explicit resume

### Requirement: Funnels and custom websites
The workspace SHALL let a user create, preview and publish a funnel or website with a working lead handoff.

#### Scenario: A site version is published
- **WHEN** an authorized publisher validates a preview and domain
- **THEN** the approved version is activated, form submissions create scoped contacts, and the previous version can be restored

#### Scenario: Custom code is previewed
- **WHEN** the editor previews custom HTML, CSS or JavaScript
- **THEN** the preview is isolated from workspace credentials and cannot silently publish itself

### Requirement: Controlled campaign and contact automation
The workspace SHALL separate preparation from authorized external effects.

#### Scenario: An owner reviews an advertisement
- **WHEN** the owner approves the creative, ad account, budget and schedule and requests launch
- **THEN** only the approved campaign may start and the UI reflects provider state or actionable failure

#### Scenario: AI prepares a reply, voice message or call
- **WHEN** the action is unsupported, has no required permission, or lacks required customer consent
- **THEN** the workspace may prepare a draft but does not send, dial or bypass a human takeover
