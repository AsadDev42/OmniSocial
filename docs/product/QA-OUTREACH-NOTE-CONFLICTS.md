# Keep Outreach reply notes from rewinding history

**Baseline:** r276 `3f7c072`; synthetic browser-only fixtures. No actual messages or external accounts.

| Check | Before | After |
| --- | --- | --- |
| Overview due item → exact Outreach record | Opened the correct brand for the first sender, distinct from the similarly named brand for the second sender. | Still exact after browser Back and reopening. |
| Recording an incoming reply while another tab adds a stop | Finishing the note rewrote the stopped brand's Closed status to Sent, and also restored an unrelated brand's old message date. The separate do-not-contact entry stayed recorded. | On any ambiguous saved-list or stop change, the note writes nothing. The current browser account can copy the text from the read-only recovery field before reloading. |
| Capturing when the stop alone changes | The note form did not check saved do-not-contact state. | Even if the Outreach rows did not change, an active stop added or removed elsewhere invalidates the open note edit. |
| Cancel, fresh retry and reload | The usual finished note persisted. | Cancel leaves the bytes untouched. A fresh retry saves only that brand's four note fields; the correct status, stop and the other sender's history remain intact. |

New acceptance fixture `scripts/qa_outreach_note_conflicts.py` verifies these everyday journeys at 320px, 390px and 1440px. Recovery is not a persisted draft, does not copy automatically, and does not survive a browser account change. No outbound requests occurred.
