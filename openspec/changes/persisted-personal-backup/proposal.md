## Why
A backup from an older tab could show success while excluding newer records saved by another tab. Restoring that file could replace current records with an old copy.

## What Changes
Export the saved Personal workspace from one checked browser-storage snapshot instead of mixing a stale in-memory tab with current records. Read the saved Personal Composer draft. Refuse the download when the snapshot can't be read safely. Preserve existing restore rules, scope exclusions, and device-media limits.
