## Why

Node 22.13 is supported, but its built-in SQLite API does not yet expose `DatabaseSync.isTransaction`. A conditional rollback incorrectly skipped cleanup and a later Team request failed with 500.

## What changes

Use the runtime flag when present. On the older supported runtime, request rollback and ignore only SQLite's exact no-transaction result. Keep all earlier permissions and successful transactions unchanged. Cover a real denied/stale Team request and confirm the next valid request proceeds.
