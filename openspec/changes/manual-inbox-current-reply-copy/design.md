## Approach

Reuse the raw Inbox storage snapshot guard and add operation-specific feedback. A stale or unreadable snapshot must not initiate any clipboard operation. Do not reload or replace the user's view automatically. Reverting the guarded copy handler restores the previous behavior without data migration.
