## Why
A filtered Calendar day opened a broader Queue. A newly saved draft had no direct reopen action. Connection detail history did not distinguish identical handles in different workspaces.

## What Changes
- Carry a Calendar day's existing workspace, platform, and status into Queue and preserve them on Back or reload.
- Offer a direct Queue action after saving a Personal draft.
- Bind connection history to the original browser mode, server, signed-in identity, and workspace.

## Capabilities
### New Capabilities
- `exact-planner-navigation`: focused date, draft, and connection navigation.

### Modified Capabilities
None.

## Impact
Browser navigation and tests only. No provider, authentication, schema, or publishing changes.
