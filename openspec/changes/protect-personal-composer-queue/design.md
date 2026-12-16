## Context
A Personal save rewrites the entire local queue. A comparison of only the current post cannot detect stale siblings.

## Decision
Compare with the existing queue matcher just before local mutation. Normalize legacy posts only where necessary. A stale queue or failed read must not write posts or assignments or clear the edit. Leave CSV's strict entry guard intact. Reuse the existing alert and toast with a copy, reload, and reopen instruction. The conflict copy remains in the form, not in another persistent store.

## Boundaries
This is an optimistic stale-view check, not a browser-wide atomic lock. It does not cover simultaneous writes between read and set, unrelated Queue actions, server synchronization, or Team writes.
