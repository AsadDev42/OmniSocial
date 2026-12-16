# Repeat draft expiry

**Before:** Choosing a repeat interval set no final date. A campaign could produce a later draft after it ended.

**Now:** In Compose, choose an interval and set **Repeat through**. The date is optional and inclusive in the post's time zone. Queue names the limit; it does not give a copied post permission to publish. A repeat on the last date can create one draft and carries the same limit. A repeat after it does not create a draft. Existing posts, drafts and posting times are kept.

- **Browser:** Compose saved, reloaded, reopened and cleared the date at 320, 390 and 1440px. Record publication created a draft exactly on the New York boundary, preserved its first comment and allowed Undo. After the limit, recording the original still worked and neither it nor the direct repeat action made a later draft. Desktop CSV export/import and JSON backup/restore retained the end date.
- **Local API:** migration 28 preserved the old interval and blank-by-default expiry, and was idempotent. The real API checked invalid dates, cadence, author/workspace permissions, stale explicit actions, duplicate prevention, stopping without deleting past drafts and both versions of the Personal Sync contract.
- **Local scheduler:** synthetic receipts confirmed both original posts while only the eligible repeat was stored. The fixture pins transport to an isolated address; no real account, credential, publication or production receipt was used. Separate YouTube title save, sync and manual-only behavior remain covered by their regression.

Settings and data: an empty end date means no end. Stopping the source does not delete or edit earlier copies. The limit protects repeat drafts, not independent scheduling or a manual Duplicate. Update the API and scheduler together before accepting new limits; do not leave a pre-28 worker running beside a current API. Older sync clients cannot replace records carrying limits. A current app keeps its local limited posts when the configured backend does not understand the field.

Run:

    node --test backend/test/repeat-expiry.test.js backend/test/youtube-personal-title.test.js
    CHROMIUM_PATH=/path/to/chromium python scripts/qa_repeat_expiry.py

This closes the repeat end-date workflow, not the whole scheduling track. Shared recurring categories, variations and actual provider delivery are out of scope. Server manual status updates and provider posting are not newly automated.
