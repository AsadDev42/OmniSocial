## Why
On #41, explicit moves and server refreshes in both directions could overwrite unrelated Personal writes from another tab. The team record changed correctly on the server; its cache update was unsafe.

## Impact
Reconcile only the moved record and its selected local assignment against current browser storage. Preserve unrelated records and drafts. No API, permissions, database, design, delivery or logo changes.
