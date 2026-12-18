## Why
A provider setup dialog can outlive its workspace or screen. The app also reports a connected account after an HTTP success without checking the confirmation receipt.

## What Changes
Keep setup tied to the original workspace, session, screen and account. Validate the start and final receipts before offering verification or reporting success.

## Capabilities
### New Capabilities
- `connection-confirmation-context`: Provider setup context and confirmation result.

## Impact
Connections and the standard-provider handoff UI. No changes to API shape, provider calls, roles, storage, direct OAuth, branding, or Calendar.
