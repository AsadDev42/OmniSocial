# Bind Disconnect to the reviewed account and confirmed outcome

1. Reproduce the two user-visible errors first: open the wrong-time dialog through a normal second-tab sign-out, and disconnect normally while the follow-up read is offline.
2. Use the existing dialog and auth/connection sequence. Capture exact identity up front; stop before sending on changes. Trust only a matching, disconnected receipt, and do not revive older state.
3. Verify unchanged sibling and cross-workspace rows, actual token cleanup, Cancel and local marks on phone and desktop. No provider credentials or changes to server behavior.

[OpenSpec](../../../openspec/changes/bind-disconnect-receipt/).
