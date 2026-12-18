# Manual thread handoff in Personal Queue

## Product review

Open the exact saved post in **Queue → Open thread**. The saved opening caption and replies appear in order with the selected platform and account. Each stored text, media URL, and alt description can be copied separately. If the browser holds the opening post’s media locally, the user keeps the existing Queue media controls. Nothing is opened, downloaded, sent, scheduled, or marked posted by this handoff.

The browser test edits and reorders an existing fixture thread in Compose, saves it, and reloads Queue before testing copy. A second post with the same caption cannot open that thread. Clipboard interactions are captured with a browser stub; no real social account, message, or system clipboard is used.

## Technical review

Chromium at 320, 390 and 1440 px: exact account and part order, separate media/description/text copy, in-dialog copy feedback and selection fallback if access is denied, no overflow, Escape returns to the opener, no content writes or external requests. A change in a second tab closes the stale dialog; reopening after reload shows the newer saved part. Hosted Team threads, actual provider publishing, and platform-specific reply delay are not tested or enabled by this change.

Reproduce: `CHROMIUM_PATH=/path/to/chromium python scripts/qa_manual_queue_thread.py`.
