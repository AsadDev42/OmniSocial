## Why

A genuine provider success can arrive after a Ready post was edited. A selected-column comparison omitted platform options, alt text, and threads and could mark that unsent revision Posted.

## What Changes

- Use the saved handoff receipt to verify the exact dispatched snapshot, then compare its delivery-relevant fields with the current revision inside the success transaction. Exclude only timestamps, order, assignment, approval actor and reporting metrics; those edits do not authorize a new post.
- Keep the historical successful attempt, but distinguish an older revision from the current saved post. Do not generate repeats or follow-up jobs for a mismatched revision.
- Preserve scheduling behavior for the newer explicitly Ready revision and existing behavior for unchanged deliveries. Do not change the public UI, operator-confirmation routes, or provider interfaces.

## Capabilities

### New Capabilities

- `publish-success`: Scheduler success updates only the exact dispatched revision.

### Modified Capabilities

## Impact

Scheduler success transaction, saved queue history and local fixture tests only. This builds on the existing private receipt table and adds no new database migration.
