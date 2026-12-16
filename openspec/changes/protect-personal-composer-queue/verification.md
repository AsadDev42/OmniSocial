# Personal Composer: stale queue protection

Base: main d53d59b (#35). Local Chromium, fictional records only. No provider, email, social account, or hosted delivery tested.

**Before:** creating an Instagram post with a LinkedIn variant and editing one destination in each of two tabs could silently undo the first save. The old caption was present after reload, on Calendar, in the CSV and in the JSON backup. The regression test failed on the stale sibling save.

**After:** Compose compares the persisted queue with its current Personal rows before mutating anything. The operator can copy unsaved changes from the open form, reload, reopen Queue, and reapply the intended edit. No automatic merge or durable storage of unsaved edits is promised.

| Check | Local result |
| --- | --- |
| qa_personal_queue_conflict.py | 320, 390, 1440 px: stale edit rejected, both captions and comment preserved after manual retry and reload, Calendar, CSV, JSON, failed storage read and stale confirmation rejected |
| qa_csv_handoff.py | 320, 390, 1440 px: CSV-specific edit and stale-deletion guards passed |
| qa_composer_carousel_roundtrip.py | 390, 1440 px: exact original bytes in local Queue, cancel, reload, isolation and sync guard |
| qa_cross_post_destinations.py and qa_platform_variants.py | 390, 1440 px: exact secondary account, independent captions, reload, edit and retry |
| qa_post_outreach_csv.py | 390, 1440 px: personal-only export, device attachment omission, import and history |
| qa_workspace_draft_isolation.py (adapted locally) | 390, 1440 px: real loopback Express and disposable SQLite; chose Manual in first run, inserted a synthetic connected channel in SQLite to exercise the workspace gate. Personal and Team saved independently. No real connection verified. |

The optimistic guard covers local Compose only. No assertion about truly simultaneous storage writes, other queue commands, remote synchronization, or Team-only changes.
