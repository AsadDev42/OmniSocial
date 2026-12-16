## Ownership rule
Only changes to the persisted Personal representation can justify a Personal cache write. For Compose, look at the old and server-returned post scopes before mutating the row. For Team refresh, keep separate flags for rendering changes and persisted membership changes. An ordinary Team-only save retains the actual server result without depending on browser storage access.

## UX
Keep existing queued actions, confirmation, error and success messages. On Team-only success restore the previous in-tab draft fields and update only the tab's active draft scope. Do not clear or rewrite the browser's saved Personal draft.

## Out of scope
Explicit moves across Personal and Team, scheduler state, and other local write entry points keep their existing behavior. This is not a general multi-tab lock or a claim of hosted-provider verification.
