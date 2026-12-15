## Why

The signed-in WhatsApp Inbox offers browser-local contacts instead of active workspace teammates. In the two-server test, the Owner's options were Unassigned and their own email even with an active Editor in the workspace.

## What Changes

- Use the authenticated workspace’s eligible teammate directory for hosted assignments and a stable member identifier.
- Keep local-demo assignment separate. Keep legacy text visible as historical metadata, without treating it as a matching member.
- Make hosted Mine use authenticated member identity. Do not change provider transport, message delivery, or local download behavior.

## Capabilities

### New Capabilities

- `whatsapp-workspace-assignment`: Workspace-scoped assignment and Mine filtering for the shared Inbox.

### Modified Capabilities

None.

## Impact

Inbox UI, authenticated assignment API, SQLite metadata migration, and independent-session QA only. No outbound messages, provider configuration, or deployment.
