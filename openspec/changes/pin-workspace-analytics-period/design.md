## Decision
Resolve one exact workspace/period summary per display build. Use it for KPI values, deltas and the existing scoped CSV calculation. Preserve the existing request-generation and exact-session checks and show a loading status until a matching report arrives. After a failed new-period read, show the existing error and unavailable values, never the previous period.

## Non-goals
No new requests, data paths, range calculations, roles, provider integrations or Personal/Workspace merging. A first record typed by a local user remains manual.
