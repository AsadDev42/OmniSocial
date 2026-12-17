## 1. Trace and prove

- [x] Reproduce scheduler handoff timeout, a saved revision edit and misleading positive resolution through the local API.
- [x] Define migration and no-backfill boundary; leave existing UI and negative resolution unchanged.

## 2. Implement and verify

- [x] Journal the server-only revision receipt before provider handoff and compare it inside the owner/admin resolution transaction.
- [x] Verify unchanged, edited, absent, ambiguous and out-of-scope attempts with synthetic provider/SQLite fixtures.
- [x] Validate OpenSpec and record broader checks and explicit limits before release.

24/24 targeted backend checks passed, including the migration, private receipt, legacy no-backfill, positive/negative routes, and scheduler. Strict OpenSpec validation passed with telemetry and update checks disabled. No browser positive action or real provider delivery was tested or enabled.
