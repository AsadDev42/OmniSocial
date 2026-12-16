## Implementation plan
1. Reproduce using synthetic local data: Team → Add local assignee → role change. Check navigation and control sizes against real browser output.
2. Adapt app.js roster and workspace.css only. Use existing Edit → Save plus local storage errors and focus restoration. Keep compact actions in one group. UI/UX Pro Max mobile-first review: verify coarse 44 px targets, stacked content and keyboard focus.
3. Update the Team scope test and cycle 41 contract, then check local save, cancel, reload, Settings focus and loopback invitation at 320/390/1440. No provider calls.

## Boundaries
Same sm-employees schema and assignment IDs. Shared access still uses separate workspace endpoints with existing server roles. No API, MCP, permission, authentication, email or database changes. No theme or logo change. Roll back the UI patch without a migration.
