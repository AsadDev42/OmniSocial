# Read guest inline notes in Queue

On r261 (3435487), a guest could save a caption-anchored note and see it in their review, but the authorized Queue history still counted only standard responses. This reproduced at 390 px with fictional Editor, Admin, and guest roles.

Queue now includes the inline note in its response count. Open that exact link’s Review history for its quote, text and time. Approved, change-requested and ordinary comments keep their existing meaning. The history still belongs to the original authorized scope; later links for the same post do not inherit notes. Standard history works on older servers that omit the added fields.

## Verification

- Chromium at 320/390/1440, disposable Express/SQLite: Editor creates a post and a private review link; a signed-out guest submits a note; the authorized Admin reads both types of feedback, marks the count seen simply by opening the history, retains old-version history, and sees no cross-link feedback. Existing changed, revoked and expired links still behave as expected.
- Focused API fixture verifies authorized metadata, exact quote and author, note omitted from metadata and from a distinct same-post link, non-issuer role denied, no token in detail and no caching. No role, schema, share creation, feedback write, or publish status change.
- Strict OpenSpec and syntax passed. No real client, outbound messages, or production verification. The new readback requires the updated backend; a static Pages release is not a hosted-backend upgrade.


## Keyboard recovery in Review history

On r263, activating Try again removed the focused control and moved the active element to the document body. The next Tab did not return to that review. The 1440 px loopback regression reproduced this with a real Admin session and a transient 503 on the exact authorized history read.

Retry now returns focus to that card's original Review history summary before replacing the button. After a repeated 503, one Tab reaches the same retry; a valid response keeps focus there and marks that link's feedback read. If the loaded card loses access while focused, the unavailable message keeps focus in that place and the card's prior content and actions are removed. Focus outside the card is not moved.

The regression at 320/390/1440 uses disposable Express/SQLite sessions. Only the transient failures are injected; after the fixture Admin becomes a Viewer, the real API denies the exact former link. The test rechecks inline and standard feedback, earlier-version isolation, revocation and expiry. No provider, real client, new backend behavior, or full product acceptance is implied.
