## Why
A deep link into a new workspace suggests sign-in is mandatory even for Personal planning. Reloading Settings loses the intended screen; sign-up can succeed and strand the user there. The generic success link always goes to Overview.

## What Changes
Replace the numbered detour with an explicit server/local choice, keep the requested section attached to this browser history entry, and guide the user to it after setup. Keep the existing single sign-in form and return to the choice if no server is available.

## Capabilities
### New Capabilities
- `workspace-entry`: destination-aware entry to a gated section.

## Impact
index.html, workspace.css and app.js. Settings, Connections, authenticated WhatsApp and local planner entry. No API, MCP, database, publishing, logo, Calendar, invitation consent, token scope or provider change. Verify the real local server lifecycle separately from fixture channel status.
