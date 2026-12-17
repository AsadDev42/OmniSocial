# Workspace Analytics exact sync choice · December 18

**Before:** On main `bd44d1f`, a workspace with a Facebook Page and an Instagram account sharing the same handle silently switched from Instagram to Facebook when the operator selected the 7-day report. The real loopback browser read reported selected connection 2 after the operator had selected connection 3. No provider sync was started in the reproduction.

**After:** A connected channel choice survives a reporting range, saved report reload, and the completion of an explicit sync in the same workspace and server session. If the choice becomes unavailable or shows a different account, choose again before syncing. A new view with multiple channels starts with no sync target. Selecting a sync target does not change the workspace-wide CSV or start a provider request.

## Product QA

Run `CHROMIUM_PATH=/path/to/chromium python3 scripts/qa_workspace_analytics_sync_selection.py`. All eight combinations passed: 320, 390, 768 and 1440 pixels, in app Light and Dark. Each run used a separate localhost server and disposable SQLite database. In the signed-in app:

- Select the exact Instagram channel, choose 7 days, reload the saved metrics, then start a sync. Only connection 3 in workspace 2 produced a saved observation, with 301 followers and 0 reach.
- Choose the Facebook Page without syncing; the same workspace CSV still includes the observed Instagram row, preserves 0 reach and leaves unrecorded profile views blank.
- Rebind the Instagram test entry, remove it, and verify that no other channel can be synced until explicitly selected. Visit another workspace and return, then reload the page. Neither operation carries a selection between workspaces or starts a sync.
- The browser stays within the viewport; no requests went outside the test origin. The backend provider adapter was an in-process fixture.

## Technical scope

This browser change preserves the existing API, roles, report scopes, storage, branding and Calendar. Strict OpenSpec delta: `retain-workspace-analytics-channel`. It is not proof of a hosted service, live data, provider permissions or a production delivery.
