## ADDED Requirements

### Requirement: Browser drafts must not use browser-stored provider credentials
The browser SHALL neither accept nor persist provider keys, SHALL remove the obsolete browser credential container without loading the contents, and SHALL label cloud providers as unavailable until server-side configuration exists. Rules SHALL generate drafts without networking.

#### Scenario: Opening an existing configuration
- **WHEN** the app loads settings from the earlier browser-key prototype
- **THEN** the old key container is discarded without reading, cloud modes revert to rules, and settings show the server requirement.

### Requirement: Ollama drafting stays on the originating computer
The browser SHALL make optional model calls only to the supported loopback address and path, without credentials or redirects, after local consent and escalation checks.

#### Scenario: Remote URL or blocked message
- **WHEN** an operator tests a non-loopback URL, opted-out message, or message needing escalation
- **THEN** the app issues no model request and does not send any outbound message.
