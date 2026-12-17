## Decisions
Use existing hash and history entries; keep scope in the history, not a query containing account identity. New post still takes date and workspace, not the view's platform or status. A mismatched connection history item falls back to the current directory, never changes workspaces for the user, and does not restore previous directory filters.

Client group is an in-session view filter, not a permission or publishing rule. Apply its predicate before Calendar aggregation and Queue pagination. Day/List use the native planner predicate; preserve the existing grid, accounts, storage, and provider contracts. Exact saved-post receipts bypass list filters.

Client group reads use the existing workspace endpoint. A private in-memory session/workspace key invalidates the cached list, selection, outstanding read and open manager on a scope change. Signed-in fetch failure is not a transition to local mode. Group edits continue through existing server authorization; only local edits write the browser-local group list.

The planner's explicit workspace can differ from the active Team workspace. Treat group compatibility as a view rule: no filter for conflicting scopes, no changed permissions, and no automatic Team workspace switch. Keep the original in-memory selection for the compatible view. Queue declares the paused filter and clears bulk selection when the user switches workspace or opens a scoped date.

A dated Queue entry also records its client group reference in browser history state. Group names, tokens and captions are not stored in the URL. Verify the group from the active scope before rendering matching rows; an unavailable reference never falls back to all posts. The unfiltered or explicitly incompatible workspace behavior from the preceding change remains intact.
