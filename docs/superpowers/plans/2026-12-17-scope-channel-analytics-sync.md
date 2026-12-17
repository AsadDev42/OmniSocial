# Exact Workspace Analytics Sync

Baseline d467d32: Analytics selects the second workspace's channel; the sync button sends only period, so the real API falls back to the first workspace and reports 404. The same body with workspace ID saves one synthetic record to the selected workspace. Hosted-origin preflight sends 404 on workspace summary, channel sync, and the repository GET that shares its panel. The verified-owner Personal input still writes stats by user ID, not workspace.

Acceptance: real user-facing Analytics open, select exact second workspace channel, sync, prove the returned receipt and second workspace summary, confirm workspace 1 unchanged, re-open after changing workspace and drop stale response. For viewers show reports but no sync control. Support exact CORS routes, not a wildcard; legacy callers remain unchanged. Use no real provider or client data. Existing visual system, Calendar, logo, provider adapters and separate GitHub writes are out of scope.

## Verified changes on r223 (06325fc)

- Before: from the real screen with workspace 2 selected, the browser sent only `{"period":30}`. The real loopback API returned 404 (“Channel connection not found in this workspace”). Explicit workspace 2 was a positive control: one fictional snapshot; workspace 1 stayed unknown. The workspace endpoints returned 404 on hosted-origin preflight while Personal returned 204.
- After: Chrome verified 390 and 1440 widths. The same UI click sends `{"workspace_id":2,"period":30}`; the API returns exactly workspace 2/channel 2 and one synthetic snapshot. The summary for workspace 1 stayed unknown. A deliberately delayed workspace-2 read was discarded after a real Team workspace switch; viewer/wrong-workspace sync refuses and no provider call was made for those. CORS now passes exact read and channel sync, rejects wrong method/invalid path. The Personal control checks its legacy owner-only summary and leaves the workspace snapshots untouched.
- Targeted backend 18/18. No hosted release or real account/provider analytics verified. No new GitHub writes enabled.

The route also rechecks active workspace membership, session and exact connection before saving provider results; a disconnected, disabled, replaced or revoked target is not reported as synced. An empty provider page returns no snapshots. These guards were checked with a fictional local provider, not live Meta.
