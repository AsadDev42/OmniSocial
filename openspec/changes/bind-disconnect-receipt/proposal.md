## Why

An old Disconnect dialog can outlive its signed-in tab. A failed connection refresh can also leave Accounts looking connected after the server has already removed that connection.

## What Changes

Bind Disconnect to the exact visible connection, workspace, and signed-in session before asking once. Treat a confirmed response for that same disconnected row as authoritative even if the following GET fails. Ignore old reads and never show success for an unconfirmed mutation. Local marks remain local.

## Capabilities

### Modified Capabilities
- `connection-lifecycle`: Bind a disconnect to the reviewed account and clear stale Connected UI after a confirmed server response.

## Impact

Browser state and its tests only. No backend schema, token behavior, provider transport, branding, or publishing policy changes.
