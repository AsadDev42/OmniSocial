# Team saves and the browser's Personal queue

Base: main `02e71ef` (#40). Local Chromium against disposable Express/SQLite, with real owner/editor sessions and a synthetic connected-channel record. No provider call, account or publish action.

- Before: after the first tab saved a newer Personal caption, both an unrelated Team Composer edit and an unrelated Team refresh in the second tab independently restored the old caption. The server accepted the Team edit; this was a browser-cache overwrite.
- After: Team-only saves and refreshes update the displayed server records without writing Personal posts, assignments or the saved Composer draft. The stashed form still opens; both independent edits survive reload.
- The 320px editor, 390px owner and 1440px editor each passed both Team-only paths with exact Personal storage comparisons and no Personal storage writes. The 390px owner also moved an authorized server post to Personal and moved it back; the cache correctly reflected both explicit transitions and retained the unrelated record.
- Adjacent checks passed: Personal save conflict and CSV handoff (320/390/1440px), Carousel (390/1440px), Team invite handoff (320/390/1440px), and local workspace draft isolation (390/1440px; opening Manual and satisfying the channel gate with the synthetic record).

This patch does not add multi-tab atomics to explicit scope transitions or other queue actions, and it does not establish production hosting readiness.
