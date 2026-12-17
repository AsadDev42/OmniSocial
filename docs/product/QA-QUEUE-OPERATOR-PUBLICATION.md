# Record checked publication in Queue

**Before:** In r259, an owner opening the exact held delivery for a matching submitted post could only record a negative result. Both themes at 320px reproduced the missing positive action in the running app.

**After:** In **Queue → Review delivery → Record as published**, an eligible operator confirms they have already seen the exact submitted post published on the named original account. The action records their finding. It does not call the provider, send, automatically retry or treat the saved handoff receipt as proof of publication.

The read-only capability is advertised only on the exact delivery record. It does not expose the submitted revision digest. The server still checks current owner/admin rights, a single settled attempt, the private handoff receipt and the exact Ready revision on submit. Old servers and missing, changed, ambiguous or in-flight attempts cannot offer the new action. The negative result keeps its separate retry step.

## Local evidence

`CHROMIUM_PATH=/path/to/chromium python3 scripts/qa_delivery_published_review.py` passed all eight combinations at 320, 390, 768 and 1440px with Light and Dark app settings. The neighboring negative-hold, delivery-status and exact-retry browser suites passed. Real Queue actions used the existing local API and disposable SQLite, with provider access disabled. Checked Cancel and keyboard focus, stale edit and role refusal, recorded Team status, record after reload and an intentionally lost response re-read without a second write. No provider verification or production delivery was exercised. Existing browser-only drafts are not downloaded or replaced.
