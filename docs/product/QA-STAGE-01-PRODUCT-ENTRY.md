# Stage 01 · Product entry and recovery

Baseline: main `c818ab2` (#82). Three separate entry problems were observed before this change.

| Problem | Corrected behavior |
|---|---|
| A signed-in Editor with no eligible channel got only a route to view-only Connections, with no actionable Connect or Continue. | The gate stays locked, explains that an admin or owner must connect a channel, and opens the existing Team directory. |
| Existing browser-only Personal drafts became unreachable in Queue when an authenticated owner lacked a channel. | Matching browser owners can review and copy saved Personal draft text while the workspace stays locked. Synced posts, Team drafts, and another browser owner's cache do not appear. No edits, media restore or automated posting are added. |
| A connected-but-expired row opened direct work routes while Connections hid Continue. | The gate and Continue require the same eligible current-workspace channel. Expired rows show Reconnect required; a valid channel still allows entry. |

`scripts/qa_personal_draft_entry_recovery.py`: six Chromium runs at 390/1440 cover signed-out setup, Editor action, same- and wrong-owner recovery, a cross-tab owner change, exact clipboard text and an expired-only vs valid-channel gate. All browser API calls are read-only fixture requests. The reconciled onboarding harness also passed 320/390/1440 against disposable Express/SQLite, including provider-independent Manual Inbox, pending versus verified channel fixtures, sign-in reload, and the separate Queue gate. The unchanged #82 harness still contained the pre-existing stale Inbox-to-Connections assertion; that outdated test was not changed by this patch.

No real provider was contacted. No workspace data, permissions, authentication rules, scheduler, assets or Calendar behavior changed. Hosted entry still requires a trusted deployment.
