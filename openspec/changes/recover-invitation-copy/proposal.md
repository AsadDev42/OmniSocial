## Why
Clipboard denial led to a bare instruction to select text that was not available. Reproduced at 320, 390 and 1440 CSS px with real Chromium permission denial and a disposable server invitation.

## What Changes
Use the existing member-row Copy action. When the browser refuses the automatic copy, offer an explicit and temporary manual selection after a second authorization and freshness check. No automatic send or additional link is created.

## Capabilities
### New Capabilities
- `workspace-team`: safe manual recovery for a denied clipboard write.

## Impact
Invitation UI and existing native dialog only. No API, storage, audit, permissions, auth, provider, Accounts, Calendar or brand changes.
