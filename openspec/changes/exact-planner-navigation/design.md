## Decisions
Use existing hash and history entries; keep scope in the history, not a query containing account identity. New post still takes date and workspace, not the view's platform or status. A mismatched connection history item falls back to the current directory, never changes workspaces for the user, and does not restore previous directory filters.

Client group is an in-session view filter, not a permission or publishing rule. Apply its predicate before Calendar aggregation and Queue pagination. Day/List use the native planner predicate; preserve the existing grid, accounts, storage, and provider contracts. Exact saved-post receipts bypass list filters.
