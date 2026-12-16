## Why

A full browser can close the reply dialog without saving its text. A second tab can also replace the Inbox list it loaded earlier, deleting another tab's newly logged message.

## What Changes

- Keep the reply editor open on failed validation or persistence. Save only while the same message and Personal session still own the edit.
- Require the current Inbox storage snapshot for browser mutations. If it changed, don't overwrite it; keep the typed reply available for copying before reloading.
- Preserve explicit manual delivery recording and the separate, provider-dependent inbox paths.

## Capabilities

### Modified Capabilities
- `manual-inbox`: Preserve typed replies and reject stale storage writes.

## Impact

Browser-only Inbox behavior, shared dialog's opt-in save callback, and local save bookkeeping. No API, storage schema, provider transport, or design system changes.
