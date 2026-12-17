## Why

The standard client review shows the correct unavailable state when a link is replaced or revoked, but the inline notes panel can remain interactive and display the previous caption quotation. A client should not see stale feedback controls or need to retype a note.

## What changes

- Use one unavailable state for standard and text-anchored feedback.
- Verify that the optional inline notes route is supported before offering it.
- Keep only a client's own unsent text available to copy until the dialog closes.
- Do not change link issuance, membership, publishing, review revision, or hosted permissions.
