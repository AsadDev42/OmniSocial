# Record checked publication in Queue

**Before:** In r259, an owner opening the exact held delivery for a matching submitted post could only record a negative result. Both themes at 320px reproduced the missing positive action in the running app.

**After:** In **Queue → Review delivery → Record as published**, an eligible operator confirms they have already seen the exact submitted post published on the named original account. The action records their finding. It does not call the provider, send, automatically retry or treat the saved handoff receipt as proof of publication.

The read-only capability is advertised only on the exact delivery record. It does not expose the submitted revision digest. The server still checks current owner/admin rights, a single settled attempt, the private handoff receipt and the exact Ready revision on submit. Old servers and missing, changed, ambiguous or in-flight attempts cannot offer the new action. The negative result keeps its separate retry step.

## Local evidence

`CHROMIUM_PATH=/path/to/chromium python3 scripts/qa_delivery_published_review.py` passed all eight combinations at 320, 390, 768 and 1440px with Light and Dark app settings. The neighboring negative-hold, delivery-status and exact-retry browser suites passed. Real Queue actions used the existing local API and disposable SQLite, with provider access disabled. Checked Cancel and keyboard focus, stale edit and role refusal, recorded Team status, record after reload and an intentionally lost response re-read without a second write. No provider verification or production delivery was exercised. Existing browser-only drafts are not downloaded or replaced.


## Exact post handoff from Publishing status

On r267, a saved browser-only draft could share a number with the server post. Its number overrode the server ID lookup. At 1440 px the exact held Team delivery card copied the separate draft's caption and opened that draft in Personal Compose.

Copy and Edit now require the loaded post to match the authorized server ID and workspace; a synced Personal copy must belong to the signed-in account. If it is absent, exact delivery review remains available and explains why Copy and Edit are unavailable. No automatic download, data replacement, publish, or retry is triggered. This is an identity check, not a claim that an older local copy represents the submitted revision.

`scripts/qa_delivery_action_identity.py` checks the real clipboard and Compose scope at 320 px light, 390 px dark, and 1440 px light. A same-number local draft can no longer shadow the Team post; an unmatched server-only Personal attempt remains reviewable and offers neither local action. After an explicit download, the real Personal row copies and edits correctly. The routed fixture rejects all browser API writes and non-loopback requests; the delivery records and statuses stay unchanged.
