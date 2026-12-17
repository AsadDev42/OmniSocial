# Windows Meta Inbox CI recovery — Dec 17

Baseline: `bdbc796` (`main`, r234). Branch: `fix/windows-meta-inbox-coordination`. Reconciled with `main` at `314f4d6`, then `5623851` without conflicts.

## Reproduction and root cause

[CI run 50081449746](https://github.com/AsadDev42/OmniSocial/actions/runs/50081449746), Windows job 154403024524, reported two failures in `meta-inbox-reply-store.test.js`:

- Restart fixture cleanup attempted directory removal before the reopened SQLite handle closed. Native Windows reproduced `EPERM`; the existing hook registration order was the cause.
- Simultaneous worker startup failed at `db.js` WAL initialization with `SQLITE_BUSY_RECOVERY` (261). The busy handler was configured after WAL. A new real-lock regression on a disposable DELETE-journal database reproduced an immediate `database is locked` failure before the fix.

The fix configures the existing 5,000 ms busy handler first and closes failed startup handles. The fixture now closes both potential handles in one ordered cleanup before removing its directory. No reply-journal assertions or worker race checks were removed.

## Verification

- Focused Windows Node 26.13.1: `node --test --test-timeout=20000 backend/test/db-startup-lock.test.js backend/test/meta-inbox-reply-store.test.js backend/test/meta-inbox-read.test.js`: **21 passed, 0 failed**.
- The new startup contention test failed before the fix and passed after it. The test confirms WAL mode, busy timeout, foreign keys and final schema version after lock release.
- Workflow CI gate: **6/6 passed**, including **212 strict OpenSpec items** and frozen identity verification on the combined branch at `8ab144f`.
- Full backend suite (`node backend/scripts/run-tests.cjs`), Windows Node 26.13.1: **829 passed, 0 failed, 0 skipped** before integration (51.2 seconds) and on the combined Windows/Node 22 fix at `8ab144f` (55.5 seconds).
- After merging unrelated current-main frontend changes at `5623851`: **14/14** startup/journal/receipt tests and **6/6** workflow checks (**214** strict specs) passed. The full suite above is attributed to its exact checked commit rather than a new full run on this synchronization.

The initial sandbox run could not connect to loopback (`EACCES`), so HTTP tests were rerun with approved loopback access and synthetic provider responses. No real messages, credentials or provider requests were used. This is local verification on Windows Node 26, not GitHub Windows Node 24 proof, hosted verification, or a merged deployment. The existing OmniSocial chat supplied the [Node 22 receipt-test compatibility fix](QA-NODE22-RECEIPT-HANDOFF.md); its separate patch is included in draft PR #129. Dot's exact identity was not confirmed through the available chat/browser connections.
