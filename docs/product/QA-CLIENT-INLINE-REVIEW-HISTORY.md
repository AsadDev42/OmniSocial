# Read guest inline notes in Queue

On r261 (3435487), a guest could save a caption-anchored note and see it in their review, but the authorized Queue history still counted only standard responses. This reproduced at 390 px with fictional Editor, Admin, and guest roles.

Queue now includes the inline note in its response count. Open that exact link’s Review history for its quote, text and time. Approved, change-requested and ordinary comments keep their existing meaning. The history still belongs to the original authorized scope; later links for the same post do not inherit notes. Standard history works on older servers that omit the added fields.

## Verification

- Chromium at 320/390/1440, disposable Express/SQLite: Editor creates a post and a private review link; a signed-out guest submits a note; the authorized Admin reads both types of feedback, marks the count seen simply by opening the history, retains old-version history, and sees no cross-link feedback. Existing changed, revoked and expired links still behave as expected.
- Focused API fixture verifies authorized metadata, exact quote and author, note omitted from metadata and from a distinct same-post link, non-issuer role denied, no token in detail and no caching. No role, schema, share creation, feedback write, or publish status change.
- Strict OpenSpec and syntax passed. No real client, outbound messages, or production verification. The new readback requires the updated backend; a static Pages release is not a hosted-backend upgrade.
