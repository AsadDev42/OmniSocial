# Design
Use the existing route dispatcher, including history and direct hashes. Use existing backend token plus current connections, never local marks. Keep manual browser mode explicit using sm-onboard-manual and retain local drafts. Do not widen API, MCP, team permissions, provider scope or change database schema. The gate is presentation only. Use Studio tokens, visible focus, stacked controls on mobile and test sticky nav clearance. Reverting UI changes requires no data migration. Do not change client review or invitation links.

## Optional channel preferences
After successful entry sign-in, open Connections. A compact form prioritizes chosen platforms within each connection state and uses the topic and role for a writing prompt. Store preferences only in this browser tab, scoped by server, user and workspace. Never use the preference to grant access. Local mode can use the same form. No migration, API or permission change.
