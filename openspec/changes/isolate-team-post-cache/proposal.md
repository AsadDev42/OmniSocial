## Why
A Team-only Compose save completes on the server but rewrites the full stale Personal queue in that tab. Refreshing unrelated Team posts also serializes the stale Personal cache. A newer browser-local save can disappear.

## What Changes
- Keep Team-only saves and Team-only refreshes in the in-memory Team view. Preserve the existing persisted-cache path for explicit scope changes and synced Personal saves.
- Restore the previous Composer form without re-writing the Personal draft on a Team-only save.

## Impact
Browser cache behavior only. No schema, server ownership, ACL, delivery, API, theme or logo changes.
