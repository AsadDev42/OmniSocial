## Why

Browser-local preview settings do not let an owner share prepared rule drafts with other workspace managers. The companion's live settings are separate and must not be changed by review or save.

## What Changes

- Store at most four versioned, inert rule drafts per exact workspace and companion installation.
- Let workspace owners and admins review drafts from the shared inbox, with no change to the companion or delivery behavior.

## Impact

- Affected specs: whatsapp-inbox
- New versioned SQLite table and scoped GET/PUT routes; additive migration from v34. Workspace deletion cascades to drafts.
- No scheduler, provider request, live send, live pause, or companion setting write. No browser storage of shared draft data.
