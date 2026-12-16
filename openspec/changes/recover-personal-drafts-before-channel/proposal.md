## Why

The signed-in no-channel gate directs Editors to Connections, where they cannot connect an account. It also hides the user’s matching Personal browser drafts, and a connected-but-expired row can unlock direct workspace navigation even though Continue rejects it.

## What Changes

- Keep the connection requirement and give Editors and Viewers a direct path to the existing Team view.
- Add a read-only Personal draft text recovery action for the matching signed-in browser owner; no change to editing, sending or sync.
- Use the same eligible workspace channel definition for the route gate and Continue, and show Reconnect required for an expired connection.

## Impact

Client routing and read-only recovery only. No storage schema, API contract, role change, provider call or published asset identity changes.
