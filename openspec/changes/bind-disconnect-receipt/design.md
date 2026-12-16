## Decisions

- Compare the browser session, workspace and exact connection row after confirmation and before DELETE. If any changed, no request is sent. Use the existing server-side admin check.
- Invalidate stale connection loads before the mutation and after a matching receipt. Reconcile only the exact unchanged cached row; a newer workspace, session or connection selection is not overwritten.
- Reuse the confirmation and current focus system. UI/UX Pro Max recommends a safe cancel default and success only after the action is confirmed. Keep the separate local mark flow.
