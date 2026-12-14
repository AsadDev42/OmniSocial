## Why
Global provider configuration cannot establish which signed-in user may receive a feed. Analytics needs a safe recovery path and exact scoped records rather than a whole-account download.
## What Changes
- Fail closed unless the operator binds a dedicated feed to one verified account.
- Preserve manual and changed browser entries; display exact committed provider analytics.
- Show English inline status and paths to Connections, Settings and manual metric entry.
## Impact
- Affected specs: live-analytics
- Affected code: Analytics UI and refresh/summary endpoints; no schema migration.
