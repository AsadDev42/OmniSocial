# Map a posts CSV with custom headers

**Baseline:** r284 `bbcbf68`. Chromium with invented account names and local-only data. No API or provider traffic.

- Before, a file without a recognized platform or caption heading could not reach row review. When one is missing, **Match columns in this Posts CSV** now shows the indexed source headings, without guessing which one to use. Platform and Caption are required and cannot use the same source. Account, Date, Time and Time zone are optional.
- A canonical file still goes directly to the existing review, even if it has additional unfamiliar headings. This first version does not offer mapping for such a file; use the template or rename the optional columns first. Duplicate known headings still give the existing error.
- A custom file's existing status, first comment, and Team columns stay in place. The same row checks reject a Team row and a bad date, and preserve the explicitly chosen caption, exact account, original file line, the existing time-zone rules and date/time when imported as Personal Draft only. Leaving the account and schedule fields unmapped does not choose an account or a time; the existing default zone is Asia/Karachi.
- Cancel in either stage or leaving Library during mapping writes nothing. Retried from Library, saved only the intended drafts, reopened the exact row in Compose, and checked the saved Queue after reload.

Verified at 320, 390 and 1440px in `scripts/qa_map_custom_posts_csv.py`, including touch sizing and route guard at the mapping handoff. No automatic third-party imports, Team imports, Sheets or provider tests.

Back and Forward cannot revive an open mapping from an earlier Library visit. A fresh file selection is required before reviewing the draft rows.
