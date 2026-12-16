## Why
At 320px a blocked browser write still produced “Saved Instagram”, showed the row, and erased the typed handle. Reload lost it. A stale status search also made View all connections return zero rows after an exact-account visit.

## What changes
Keep an unsuccessful quick add editable, separate local draft identities from provider access, avoid duplicate display handles, and restore all rows on explicit View all. Preserve exact connection history, independent Accounts filters, membership and provider permissions. No API, data shape, database or migration changes.
