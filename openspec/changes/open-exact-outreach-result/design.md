## Context
Outreach has one home, a text filter over many fields and a status selector. A specific search result is not a broad text query.

## Goals / Non-Goals
Honor explicit selection, keep free-text filtering intact, never send or mutate a record on navigation. No additional route, server fetch, branding or Calendar change.

## Decisions
Verify saved records before trusting a cached result. Use a temporary exact selection, keep the selected label visible in Search, clear incompatible status and focus the selected name. A new search leaves exact mode. Keep the plain #outreach URL free of personal data; reload opens the ordinary list, not an action. Existing navigation handles Back.

## Risks / Trade-offs
A stale local list can point to the wrong brand. Stop with a visible reload instruction rather than open the wrong row. The guard is for opening a result, not a general cross-tab conflict resolver. Rollback is the previous client; no migration.
